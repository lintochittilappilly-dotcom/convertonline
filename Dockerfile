# Conversion service for Railway. The browser app is built and served
# separately on Vercel (see README.md) and only needs VITE_API_BASE pointed here.
FROM oven/bun:1-slim

WORKDIR /app

# FFmpeg does the audio and video work. Debian's build is used instead of the
# npm static download, which is why the service reads FFMPEG_PATH below.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY server ./server

ENV NODE_ENV=production \
    CONVERT_HOST=0.0.0.0 \
    FFMPEG_PATH=/usr/bin/ffmpeg

# Railway injects PORT; the service falls back to 8787 when run by hand.
CMD ["bun", "run", "server/index.ts"]
