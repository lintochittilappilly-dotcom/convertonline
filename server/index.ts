import { randomUUID } from "node:crypto";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { convert, unavailableTargets, Unavailable, type ConvertInput } from "./convert";
import { engineStatuses } from "./engines";
import { createLimiter } from "./ratelimit";

const PORT = Number(process.env.PORT ?? process.env.CONVERT_PORT ?? 8787);
const HOST = process.env.CONVERT_HOST ?? "127.0.0.1";
const WORK = join(tmpdir(), "cof-convert");
const TTL = Number(process.env.FILE_TTL_MINUTES ?? 15) * 60 * 1000;
const MAX_UPLOAD = Number(process.env.MAX_UPLOAD_MB ?? 100) * 1024 * 1024;

/**
 * Per-IP request limits, plus a ceiling on conversions running at once so a burst
 * of parallel uploads cannot exhaust the instance. `0` turns any of them off.
 * All counters are in-memory: one replica, and a restart starts fresh.
 *
 * Measured with 100 MB 720p uploads: one job peaks at 631 MB, two at 1024 MB
 * (bun plus roughly 360 MB per FFmpeg), so the default is one job on 1 GB.
 */
const RATE_WINDOW_MS = 60_000;
const CONVERT_LIMIT = Number(process.env.RATE_LIMIT_CONVERT ?? 30);
const DOWNLOAD_LIMIT = Number(process.env.RATE_LIMIT_DOWNLOAD ?? 120);
const MAX_CONCURRENT = Number(process.env.MAX_CONCURRENT_CONVERSIONS ?? 1);
const BUSY_MESSAGE = "The converter is busy with other files. Try again in a few seconds.";

const converts = createLimiter(CONVERT_LIMIT, RATE_WINDOW_MS);
const downloads = createLimiter(DOWNLOAD_LIMIT, RATE_WINDOW_MS);
let activeConversions = 0;

/**
 * The site and the conversion service can be hosted apart (Vercel + Railway),
 * so every response carries CORS headers. `ALLOWED_ORIGINS` is a comma-separated
 * allowlist; `*` is the default and keeps local work and changing preview URLs
 * usable. Set it to the deployed site origin to stop other sites using this API.
 */
const ORIGINS = (process.env.ALLOWED_ORIGINS ?? "*")
  .split(",")
  .map((value) => value.trim().replace(/\/$/, ""))
  .filter(Boolean);
const ANY_ORIGIN = ORIGINS.includes("*");

await mkdir(WORK, { recursive: true });

type Stored = { path: string; dir: string; name: string; mime: string; expires: number };

const files = new Map<string, Stored>();

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "86400",
  };
  if (ANY_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else if (origin && ORIGINS.includes(origin.replace(/\/$/, ""))) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

const json = (data: unknown, status = 200, cors: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...cors },
  });

const refuse = (status: number, message: string, retryAfter: number, cors: Record<string, string>) =>
  new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "retry-after": String(retryAfter),
      ...cors,
    },
  });

const tooMany = (retryAfter: number, cors: Record<string, string>) =>
  refuse(429, `Too many requests from this address. Try again in ${retryAfter}s.`, retryAfter, cors);

type IpSource = { requestIP(request: Request): { address: string } | null };

/**
 * Railway's edge appends the caller to X-Forwarded-For, so the last entry is the
 * real one; anything before it came from the client and can be forged.
 */
function clientIp(request: Request, server: IpSource) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").pop()?.trim();
  return forwarded || server.requestIP(request)?.address || "unknown";
}

async function purgeExpired() {
  const now = Date.now();
  converts.prune();
  downloads.prune();
  for (const [token, entry] of files) {
    if (entry.expires > now) continue;
    files.delete(token);
    await rm(entry.dir, { recursive: true, force: true }).catch(() => {});
  }
}

setInterval(purgeExpired, 60_000);

const server = Bun.serve({
  port: PORT,
  hostname: HOST,
  maxRequestBodySize: MAX_UPLOAD,

  async fetch(request, server) {
    const url = new URL(request.url);
    const cors = corsHeaders(request.headers.get("origin"));

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (url.pathname === "/api/health") {
      return json({ ok: true, uptime: process.uptime() }, 200, cors);
    }

    if (url.pathname === "/api/capabilities") {
      const engines = await engineStatuses();
      return json(
        {
          engines: Object.fromEntries(
            Object.entries(engines).map(([name, status]) => [
              name,
              { available: status.available, label: status.label },
            ]),
          ),
          unavailable: await unavailableTargets(),
        },
        200,
        cors,
      );
    }

    if (url.pathname === "/api/convert" && request.method === "POST") {
      const gate = converts.take(clientIp(request, server));
      if (!gate.ok) return tooMany(gate.retryAfter, cors);
      if (MAX_CONCURRENT > 0 && activeConversions >= MAX_CONCURRENT) {
        return refuse(503, BUSY_MESSAGE, 5, cors);
      }

      activeConversions += 1;
      try {
        return await handleConvert(request, cors);
      } finally {
        activeConversions -= 1;
      }
    }

    if (url.pathname.startsWith("/api/file/")) {
      const gate = downloads.take(clientIp(request, server));
      if (!gate.ok) return tooMany(gate.retryAfter, cors);
      return handleDownload(url.pathname.slice("/api/file/".length), cors);
    }

    return json({ error: "Not found" }, 404, cors);
  },
});

async function handleConvert(
  request: Request,
  cors: Record<string, string>,
): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "The upload could not be read as a multipart form." }, 400, cors);
  }

  const uploads = form
    .getAll("file")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const category = String(form.get("category") ?? "");
  const target = String(form.get("target") ?? "");
  const quality = Number(form.get("quality") ?? 0.82);

  if (uploads.length === 0) return json({ error: "No file was uploaded." }, 400, cors);
  if (!target) return json({ error: "No target format was given." }, 400, cors);

  const dir = join(WORK, randomUUID());
  await mkdir(dir, { recursive: true });

  try {
    const inputs: ConvertInput[] = [];
    for (const [index, upload] of uploads.entries()) {
      const raw = (upload.name.split(".").pop() ?? "bin").toLowerCase();
      const ext = /^[a-z0-9]+$/.test(raw) ? raw : "bin";
      const inputPath = join(dir, `input-${index}.${ext}`);
      await writeFile(inputPath, new Uint8Array(await upload.arrayBuffer()));
      inputs.push({ path: inputPath, name: upload.name, ext, size: upload.size });
    }
    const [input, ...extras] = inputs;

    const result = await convert(input, category, target, quality, dir, extras);

    const info = await stat(result.path);
    const token = randomUUID();
    files.set(token, {
      path: result.path,
      dir,
      name: result.name,
      mime: result.mime,
      expires: Date.now() + TTL,
    });

    return json(
      {
        url: `/api/file/${token}`,
        name: result.name,
        mime: result.mime,
        size: info.size,
      },
      200,
      cors,
    );
  } catch (error) {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
    if (error instanceof Unavailable) {
      return json({ error: error.message, engine: error.engine }, 422, cors);
    }
    return json(
      { error: error instanceof Error ? error.message : "The conversion failed." },
      500,
      cors,
    );
  }
}

async function handleDownload(
  token: string,
  cors: Record<string, string>,
): Promise<Response> {
  const entry = files.get(token);
  if (!entry) {
    return json({ error: "That download has expired. Convert the file again." }, 410, cors);
  }

  files.delete(token);
  const body = Bun.file(entry.path);
  const encoded = encodeURIComponent(entry.name);

  return new Response(body, {
    headers: {
      ...cors,
      "content-type": entry.mime,
      "content-length": String(body.size),
      "content-disposition": `attachment; filename="${encoded}"; filename*=UTF-8''${encoded}`,
      "cache-control": "no-store",
    },
  });
}

console.log(`Conversion API on http://${HOST}:${PORT}`);
console.log(`CORS: ${ANY_ORIGIN ? "any origin" : ORIGINS.join(", ")}`);
console.log(
  `Rate limit per IP: ${CONVERT_LIMIT || "off"} conversions/min, ` +
    `${DOWNLOAD_LIMIT || "off"} downloads/min`,
);
console.log(`Concurrent conversions: ${MAX_CONCURRENT || "unlimited"}`);
console.log(
  `Uploads up to ${Math.round(MAX_UPLOAD / (1024 * 1024))} MB, finished files kept ${Math.round(TTL / 60_000)} min`,
);
console.log(
  `Engines: ${Object.entries(await engineStatuses())
    .map(([name, status]) => `${name}=${status.available ? "on" : "off"}`)
    .join(" ")}`,
);

void server;
