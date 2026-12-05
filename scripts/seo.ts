/**
 * Static SEO pass, run after `vite build`.
 *
 * Writes one HTML file per indexable route — `/convert/pdf` becomes
 * `dist/convert/pdf/index.html` — carrying that route's title, description,
 * canonical, Open Graph tags and JSON-LD, plus a no-JS summary. The app still
 * mounts over it exactly as before. `dist/sitemap.xml` is generated from the
 * same route list so the two cannot disagree.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { allPaths, escapeHtml, headTags, pageMeta, SITE_URL, type PageMeta } from "../src/lib/seo";
import { pairs } from "../src/lib/pairs";

const DIST = "dist";

/** Tags the build replaces per route; anything else in the shell is kept as built. */
const MANAGED = new RegExp(
  [
    "<title>[\\s\\S]*?</title>",
    '<meta\\s[^>]*(?:name="(?:description|robots)"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>',
    '<link\\s[^>]*rel="canonical"[^>]*>',
    '<script\\s[^>]*application/ld\\+json[^>]*>[\\s\\S]*?</script>',
  ].join("|"),
  "g",
);

const noscript = (meta: PageMeta) =>
  [
    "<noscript>",
    '  <div style="max-width:40rem;margin:4rem auto;padding:0 1.25rem;font:16px/1.6 system-ui,sans-serif">',
    `    <h1 style="font-size:1.5rem">${escapeHtml(meta.title)}</h1>`,
    `    <p>${escapeHtml(meta.description)}</p>`,
    '    <p><a href="/">Open the converter</a> · <a href="/formats">All supported formats</a></p>',
    "  </div>",
    "</noscript>",
  ].join("\n");

const shell = (await readFile(join(DIST, "index.html"), "utf8"))
  .replace(MANAGED, "")
  .replace(/\n{3,}/g, "\n\n");

/**
 * A prerendered page is only reachable on Vercel if a rewrite serves its file,
 * so a new pair without one would ship a 404. Fail the build instead.
 */
const config = JSON.parse(await readFile("vercel.json", "utf8")) as {
  rewrites?: { source: string }[];
};
const sources = new Set((config.rewrites ?? []).map((rewrite) => rewrite.source));
const unreachable = pairs.map((pair) => `/${pair.slug}`).filter((path) => !sources.has(path));
if (unreachable.length > 0) {
  throw new Error(
    `vercel.json has no rewrite for ${unreachable.join(", ")} — add { "source": "<path>", "destination": "<path>/index.html" } before the catch-all.`,
  );
}

const paths = allPaths();

for (const path of paths) {
  const meta = pageMeta(path);
  const html = shell
    .replace("</head>", `${headTags(meta)}\n  </head>`)
    .replace("</body>", `${noscript(meta)}\n  </body>`);

  const out = path === "/" ? join(DIST, "index.html") : join(DIST, path, "index.html");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
}

const today = new Date().toISOString().slice(0, 10);
const entries = paths
  .map((path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`)
  .join("\n");

await writeFile(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
);

const noindex = paths.filter((path) => pageMeta(path).robots).length;
console.log(
  `seo: ${paths.length} pages prerendered (${noindex} noindex, ${pairs.length} conversion pairs), sitemap.xml written`,
);
