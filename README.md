# All Online Converter

A file-converter site: images, audio, video, documents, archives, ebooks and PDFs.
Image and WAV work runs in the tab; everything that needs a real codec goes to the
Bun service in `server/` and comes back as a finished file.

## Run it locally

```sh
bun install
bun run server   # conversion API on 127.0.0.1:8787
bun run dev      # site on 127.0.0.1:5173, /api proxied to the service
```

`bun test` covers the PDF page-order and archive-naming rules, `bun run build`
typechecks and builds `dist/`.

## Hosting

The site is static, the conversion service is a long-running Bun process. They
are deployed separately:

| Part | Host | Why |
| --- | --- | --- |
| `dist/` | Vercel | static SPA, cheap and fast |
| `server/` | Railway | needs FFmpeg, writable temp and a process that outlives a request; Vercel functions cannot run it |

### Railway (conversion API)

1. New Project → Deploy from GitHub repo. `railway.json` and `Dockerfile` are
   picked up automatically; the image installs Debian FFmpeg, LibreOffice
   (Writer, Calc, Impress), 7-Zip and Calibre, then starts
   `bun run server/index.ts`. Those four take the image to about 3 GB, so the
   first build takes a while and later deploys reuse the cached layers.
2. Settings → Networking → Generate Domain. Note the URL.
3. Variables:
   - `ALLOWED_ORIGINS` — `https://your-site.vercel.app` (comma-separate several,
     `*` allows any site to call the API).
   - `MAX_UPLOAD_MB` — request cap, default `100`. Budget roughly
     `MAX_UPLOAD_MB × MAX_CONCURRENT_CONVERSIONS` MB of uploads in flight, then
     allow several times that: the multipart body is held in memory while it is
     parsed and again while it is written out, and FFmpeg adds its own copy.
   - `FILE_TTL_MINUTES` — how long a finished file is downloadable, default `15`.
   - `RATE_LIMIT_CONVERT` / `RATE_LIMIT_DOWNLOAD` — requests per IP per minute on
     the two public endpoints, defaults `30` and `120`; `0` turns one off.
   - `MAX_CONCURRENT_CONVERSIONS` — conversions running at once, default `1`;
     `0` removes the ceiling. Measured with 100 MB 720p uploads: one job peaked at
     631 MB, two at 1024 MB (bun 283 MB plus about 360 MB per FFmpeg). Set `2`
     only on an instance with 2 GB or more.
   - Use **one replica**. Finished files are tracked in memory, so a download
     sent to a second instance would 410.
   - Give it at least 1 GB RAM, or 2 GB if document or ebook conversion is used:
     a headless LibreOffice or Calibre run adds a few hundred MB on top of the
     job. The
     defaults (`100` MB per request, `1` at a time) came from measuring a 1 GB
     instance: one 100 MB 720p transcode peaked at 631 MB, two concurrent ones at
     1024 MB, which does not fit. Resolution moves these numbers far more than
     upload size, so watch the first few 4K jobs before raising either limit.
4. Health check is `/api/health` (already set in `railway.json`).

### Vercel (site)

1. Import the repo. Framework Vite, build `bun run build`, output `dist` — the
   included `vercel.json` sets these and rewrites deep links like
   `/sections/image` to `index.html`.
2. Environment variable for Production (and Preview, if you use it):
   `VITE_API_BASE=https://your-service.up.railway.app` — no trailing slash.
   Vite inlines it at build time, so redeploy after changing it.
3. Set `ALLOWED_ORIGINS` on Railway to the Vercel production origin. Preview URLs
   change per deployment; add `*` there only while testing.

## What works where

- **In the tab:** raster image formats, ICO/BMP/SVG minify, image compression, WAV.
- **On the service:** FFmpeg audio/video and GIF/TIFF/TGA/WBMP pictures,
  LibreOffice document conversion (DOCX, DOC, ODT, RTF, PPTX, PPT, XLSX and PDF
  output keep the layout), PDF merge, split and page rendering, TXT/HTML/MD/RTF,
  ZIP/TAR/GZIP/7Z/TAR.BZ2 repacking (RAR, 7Z and TAR.BZ2 also as input),
  EPUB/MOBI/AZW3/LIT/LRF/PDB/TCR via Calibre.
- **Not offered:** SVG and EPS output, which no encoder here can write — the
  targets are gone from the image converter rather than sitting there disabled.
  SVG is still accepted as *input* (it rasterises in the browser, see
  `/svg-to-png`). If an engine is removed from the image, its targets are the
  only ones that report missing and the notice names that engine.

## Search engines

Titles, descriptions, canonicals, Open Graph tags and JSON-LD live in
`src/lib/seo.ts`, one entry per route shape, so there is a single place to edit
them. `bun run build` finishes with `scripts/seo.ts`, which writes
`dist/<route>/index.html` for all 39 routes — `/convert/pdf` and every
conversion pair gets its own title, canonical and structured data before any
JavaScript runs — and regenerates `dist/sitemap.xml` from the same route list.
`vercel.json` rewrites each route to that file; the catch-all stays last for
anything else. The build fails if a pair is added without its rewrite, so a
landing page cannot ship unreachable.

Conversion pairs live in `src/lib/pairs.ts`: one entry per page at `/<slug>`
(`/png-to-jpg`, `/pdf-to-word`, `/mp4-to-webm`, …) carrying its copy, FAQ,
facts, related pages and the converter target it preselects. Add an entry,
add the matching rewrite, and both the prerender and the sitemap pick it up.

After a client-side navigation `src/lib/meta.ts` swaps the same tags, so titles
stay correct without a reload.

## Limits

- Uploads up to `MAX_UPLOAD_MB` (default 100) per request; merge takes 2–20 PDFs,
  split up to 500 pages.
- An archive input is refused if it would unpack to more than 512 MB. ZIP and
gzip are measured from their headers before anything is inflated, and 7Z, RAR
and TAR.BZ2 from 7-Zip's listing before it writes to disk; bzip2 records no size,
so that stream is decompressed under the same cap.
- Converted files live in the service's temp directory and are deleted after the
  TTL or on first download.
- `/api/convert` and `/api/file` are rate limited per IP (`RATE_LIMIT_CONVERT`,
  default 30/min; `RATE_LIMIT_DOWNLOAD`, default 120/min), answered with `429`
  and `Retry-After`. Counters are in memory, so they hold for one process and
  reset on restart. There is still no authentication: keep `ALLOWED_ORIGINS` set,
  and remember that a caller ignoring CORS can use the API within those limits.
- At most `MAX_CONCURRENT_CONVERSIONS` (default `1`, measured against a 1 GB
  instance) conversions run at once; while it is busy the API answers `503` with
  `Retry-After` instead of buffering more uploads.
