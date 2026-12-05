import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export const PROJECT_ROOT = join(import.meta.dir, "..");

export type EngineName = "ffmpeg" | "soffice" | "calibre" | "sevenZip";

export type EngineStatus = {
  available: boolean;
  path: string | null;
  label: string;
  hint: string;
};

const CANDIDATES: Record<EngineName, { env: string[]; commands: string[] }> = {
  ffmpeg: { env: ["FFMPEG_PATH"], commands: ["ffmpeg"] },
  soffice: { env: ["SOFFICE_PATH"], commands: ["soffice", "libreoffice"] },
  calibre: { env: ["EBOOK_CONVERT_PATH"], commands: ["ebook-convert"] },
  sevenZip: { env: ["SEVENZIP_PATH"], commands: ["7z", "7za", "7zz"] },
};

const HINTS: Record<EngineName, string> = {
  ffmpeg: "Ship ffmpeg with the server (npm i ffmpeg-static) or set FFMPEG_PATH.",
  soffice: "Install LibreOffice and set SOFFICE_PATH if it is not on PATH.",
  calibre: "Install Calibre and set EBOOK_CONVERT_PATH if ebook-convert is not on PATH.",
  sevenZip: "Install 7-Zip and set SEVENZIP_PATH if 7z is not on PATH.",
};

/**
 * The flag each tool answers to when asked for its version. 7-Zip prints its
 * build info for `i` and rejects `-version`, and Calibre only knows the long
 * `--version`, so a single flag cannot probe all of them.
 */
const PROBE_ARGS: Record<EngineName, string[]> = {
  ffmpeg: ["-version"],
  soffice: ["--version"],
  calibre: ["--version"],
  sevenZip: ["i"],
};

const LABELS: Record<EngineName, string> = {
  ffmpeg: "FFmpeg",
  soffice: "LibreOffice",
  calibre: "Calibre",
  sevenZip: "7-Zip",
};

/** Every engine the service knows about, in the order it reports them. */
export const ENGINE_NAMES: EngineName[] = ["ffmpeg", "soffice", "calibre", "sevenZip"];

const cache = new Map<EngineName, EngineStatus>();

function resolveBinary(name: EngineName): string | null {
  const { env, commands } = CANDIDATES[name];

  for (const key of env) {
    const value = process.env[key];
    if (value && existsSync(value)) return value;
  }

  if (name === "ffmpeg") {
    const bundled = join(PROJECT_ROOT, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
    if (existsSync(bundled)) return bundled;
  }

  return commands[0] ? commands[0] : null;
}

function probe(binary: string, args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    try {
      const child = spawn(binary, args, { stdio: "ignore", windowsHide: true });
      child.on("error", () => finish(false));
      child.on("exit", (code) => finish(code === 0));
      setTimeout(() => {
        child.kill();
        finish(false);
      }, 6000);
    } catch {
      finish(false);
    }
  });
}

export async function engine(name: EngineName): Promise<EngineStatus> {
  const cached = cache.get(name);
  if (cached) return cached;

  const resolved = resolveBinary(name);
  const available = resolved ? await probe(resolved, PROBE_ARGS[name]) : false;
  const status: EngineStatus = {
    available,
    path: available ? resolved : null,
    label: LABELS[name],
    hint: HINTS[name],
  };
  cache.set(name, status);
  return status;
}

export async function engineStatuses() {
  const list = await Promise.all(ENGINE_NAMES.map(async (name) => [name, await engine(name)] as const));
  return Object.fromEntries(list) as Record<EngineName, EngineStatus>;
}

export type RunResult = { stdout: Buffer; stderr: Buffer; code: number };

const concat = (parts: Buffer[]): Buffer => {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = Buffer.allocUnsafe(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

export type RunOptions = {
  cwd?: string;
  timeoutMs?: number;
  /** Stop the command once its output passes this many bytes. */
  maxStdout?: number;
};

/** Thrown when a command produced more than `RunOptions.maxStdout` bytes. */
export class OutputTooLarge extends Error {
  constructor(readonly limit: number) {
    super(`The command wrote more than ${limit} bytes and was stopped.`);
    this.name = "OutputTooLarge";
  }
}

export function run(binary: string, args: string[], options: RunOptions = {}): Promise<RunResult> {
  const { timeoutMs = 300_000, maxStdout = Number.POSITIVE_INFINITY } = options;
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { windowsHide: true, cwd: options.cwd });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    let written = 0;
    let stopped: Error | null = null;

    const timer = setTimeout(() => {
      stopped = new Error(`Conversion took longer than ${Math.round(timeoutMs / 1000)}s and was stopped.`);
      child.kill();
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      if (stopped) return;
      written += chunk.length;
      if (written > maxStdout) {
        stopped = new OutputTooLarge(maxStdout);
        child.kill();
        return;
      }
      stdout.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (stopped) {
        reject(stopped);
        return;
      }
      resolve({ stdout: concat(stdout), stderr: concat(stderr), code: code ?? 1 });
    });
  });
}
