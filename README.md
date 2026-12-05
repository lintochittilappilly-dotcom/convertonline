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
   picked up automatically; the image installs Debian FFmpeg and starts
   `bun run server/index.ts`.
2. Settings → Networking → Generate Domain. Note the URL.
3. Variables:
   - `ALLOWED_ORIGINS` — `https://your-site.vercel.app` (comma-separate several,
     `*` allows any site to call the API).
   - `MAX_UPLOAD_MB` — total request cap, default `500`.
   - `FILE_TTL_MINUTES` — how long a finished file is downloadable, default `15`.
   - Use **one replica**. Finished files are tracked in memory, so a download
     sent to a second instance would 410.
   - Give it at least 1 GB RAM: uploads are parsed into memory before conversion.
     Lower `MAX_UPLOAD_MB` if you allocate less.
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
- **On the service:** FFmpeg audio/video, PDF merge, split and page rendering,
  TXT/HTML/MD/RTF, ZIP/TAR/GZIP, EPUB.
- **Unavailable, and the UI says so before upload:** layout-preserving DOCX/PPTX
  (needs LibreOffice), MOBI/AZW3 (needs Calibre), 7Z/TAR.BZ2 (needs 7-Zip). The
  image ships only FFmpeg; add those tools and set `SOFFICE_PATH`,
  `EBOOK_CONVERT_PATH`, `SEVENZIP_PATH` to turn the targets on.

## Limits

- Uploads up to `MAX_UPLOAD_MB` per request; merge takes 2–20 PDFs, split up to
  500 pages.
- Converted files live in the service's temp directory and are deleted after the
  TTL or on first download.
- Conversion jobs are not rate limited or authenticated. Anyone who can reach the
  API can spend its CPU, so keep `ALLOWED_ORIGINS` set and consider a proxy rule
  or platform-level rate limit before announcing the site.
