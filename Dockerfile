# Conversion service for Railway. The browser app is built and served
# separately on Vercel (see README.md) and only needs VITE_API_BASE pointed here.
FROM oven/bun:1-slim

WORKDIR /app

# FFmpeg does the audio and video work and writes the picture formats the browser
# cannot encode (GIF, TIFF, TGA, WBMP). LibreOffice (Writer, Calc and Impress,
# headless) handles document conversion and keeps the original layout for the
# DOCX, DOC, ODT, RTF, PPTX, PPT and XLSX targets. 7-Zip reads and writes 7Z, RAR
# and TAR.BZ2 archives, and Calibre's ebook-convert produces and reads MOBI, AZW3,
# LIT, LRF, PDB and TCR ebooks. Debian's FFmpeg is used instead of the npm static
# download, which is why the service reads FFMPEG_PATH below.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ffmpeg ca-certificates \
      libreoffice-writer libreoffice-calc libreoffice-impress \
      7zip calibre \
      fonts-dejavu-core fonts-liberation \
 && rm -rf /var/lib/apt/lists/*

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY server ./server

ENV NODE_ENV=production \
    CONVERT_HOST=0.0.0.0 \
    FFMPEG_PATH=/usr/bin/ffmpeg \
    SOFFICE_PATH=/usr/bin/soffice \
    SEVENZIP_PATH=/usr/bin/7z \
    EBOOK_CONVERT_PATH=/usr/bin/ebook-convert \
    HOME=/tmp

# Railway injects PORT; the service falls back to 8787 when run by hand.
CMD ["bun", "run", "server/index.ts"]
