/**
 * Conversion engine.
 *
 * Raster image and WAV conversions run here, in the tab, using canvas and the
 * Web Audio API. Everything that needs a real codec — video, compressed audio,
 * documents, ebooks — is uploaded to the local conversion service in `server/`
 * and comes back as a finished file. When that service cannot handle a target
 * it names the missing engine instead of faking an output.
 */

export type Kind =
  | "image"
  | "audio"
  | "video"
  | "document"
  | "archive"
  | "ebook"
  | "pdf"
  | "other";

export const MAX_BYTES = 200 * 1024 * 1024;

/** Mirrors the service's default MAX_UPLOAD_MB; keep the two in step. */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "";
const CONVERT_ENDPOINT = `${API_BASE}/api/convert`;

export class ServerRequired extends Error {
  constructor(
    readonly format: string,
    message: string,
  ) {
    super(message);
    this.name = "ServerRequired";
  }
}

const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

const EXT_KIND: Record<string, Kind> = {
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  tar: "archive",
  gz: "archive",
  tgz: "archive",
  bz2: "archive",
  doc: "document",
  docx: "document",
  odt: "document",
  rtf: "document",
  txt: "document",
  html: "document",
  htm: "document",
  md: "document",
  ppt: "document",
  pptx: "document",
  xls: "document",
  xlsx: "document",
  epub: "ebook",
  mobi: "ebook",
  azw3: "ebook",
  fb2: "ebook",
  lit: "ebook",
  lrf: "ebook",
  pdb: "ebook",
  tcr: "ebook",
  wav: "audio",
  mp3: "audio",
  flac: "audio",
  ogg: "audio",
  m4a: "audio",
  aac: "audio",
  opus: "audio",
  aiff: "audio",
  wma: "audio",
  mmf: "audio",
  bmp: "image",
  tga: "image",
  tiff: "image",
  tif: "image",
  ico: "image",
  wbmp: "image",
  eps: "image",
};

export function kindOf(file: File): Kind {
  const type = file.type;
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("video/")) return "video";
  if (type === "application/pdf") return "pdf";
  return EXT_KIND[extOf(file.name)] ?? "other";
}

export type Target = { ext: string; mime: string; client: boolean; label?: string; op?: string };

export type Output = {
  name: string;
  blob: Blob;
  ext: string;
  mime: string;
  size: number;
  before: number;
};

export const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export async function convertFile(
  file: File,
  target: Target,
  quality = 0.85,
  category?: string,
  others: File[] = [],
): Promise<Output> {
  const label = (target.label ?? target.ext).toUpperCase();

  if (!target.client) {
    const uploaded = [file, ...others].reduce((total, part) => total + part.size, 0);
    if (uploaded > MAX_UPLOAD_BYTES) {
      throw new Error(
        `That upload is ${formatBytes(uploaded)}. The service takes ${formatBytes(
          MAX_UPLOAD_BYTES,
        )} per conversion.`,
      );
    }
    return convertOnServer(file, target, quality, label, category, others);
  }

  if (file.size > MAX_BYTES) {
    throw new Error(`That file is ${formatBytes(file.size)}. The limit for in-tab work is 200 MB.`);
  }

  const kind = kindOf(file);
  const base = file.name.replace(/\.[^.]+$/, "") || "file";
  const finish = (blob: Blob, ext: string, mime = blob.type) => ({
    name: `${base}.${ext}`,
    blob,
    ext,
    mime: mime || target.mime,
    size: blob.size,
    before: file.size,
  });

  if (kind === "image") {
    if (file.type === "application/postscript" || /\.eps$/i.test(file.name)) {
      throw new ServerRequired(
        "EPS",
        "EPS is PostScript, and neither this browser nor the conversion server has an interpreter to read it. Export the artwork as PDF or PNG from your design tool first.",
      );
    }
    if (target.ext === "svg") {
      if (file.type !== "image/svg+xml") {
        throw new ServerRequired(
          "SVG",
          "Turning a bitmap into vector artwork needs a tracer, not an encoder. Use PNG or WebP, or run the original SVG through the minifier instead.",
        );
      }
      return finish(minifySvg(await file.text()), "svg", "image/svg+xml");
    }
    const blob = await encodeImage(file, target.ext, quality);
    const mime =
      target.ext === "jpg" ? "image/jpeg" : target.ext === "ico" ? "image/x-icon" : target.mime;
    return finish(blob, target.ext, mime);
  }

  if (kind === "audio") {
    if (target.ext !== "wav") {
      throw new ServerRequired(
        label,
        `${label} is encoded by FFmpeg on the conversion server, so it cannot be written in this tab.`,
      );
    }
    return finish(await audioToWav(file), "wav", "audio/wav");
  }

  throw new ServerRequired(
    label,
    `Reading ${kind} files this way needs the conversion server. Browser-side work covers images, WAV audio and image compression.`,
  );
}

/* ---------------------------------------------------------------- server */

async function convertOnServer(
  file: File,
  target: Target,
  quality: number,
  label: string,
  category?: string,
  others: File[] = [],
): Promise<Output> {
  const files = [file, ...others];
  const body = new FormData();
  for (const part of files) body.append("file", part);
  body.append("target", target.op ?? target.ext);
  body.append("category", category ?? "");
  body.append("quality", String(quality));

  let response: Response;
  try {
    response = await fetch(CONVERT_ENDPOINT, { method: "POST", body });
  } catch {
    throw new ServerRequired(
      label,
      import.meta.env.DEV
        ? "The conversion service is not answering, so the file stayed on your device. Start it with `bun run server` and try again."
        : "The conversion service is not answering, so the file stayed on your device. Try again in a moment.",
    );
  }

  if (!response.ok) {
    const detail = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ServerRequired(
      label,
      detail?.error ?? `The conversion service returned ${response.status} for that file.`,
    );
  }

  const meta = (await response.json()) as { url: string; name: string; mime: string; size: number };
  const download = await fetch(`${API_BASE}${meta.url}`).catch(() => null);
  if (!download) throw new Error("The converted file could not be downloaded.");
  if (!download.ok) {
    // A rate limit or an expired token says why; keeping that text beats a generic failure.
    const detail = (await download.json().catch(() => null)) as { error?: string } | null;
    throw new Error(detail?.error ?? `The converted file could not be downloaded (${download.status}).`);
  }

  const blob = await download.blob();
  return {
    name: meta.name,
    blob,
    ext: target.ext,
    mime: meta.mime || target.mime,
    size: blob.size,
    before: files.reduce((sum, part) => sum + part.size, 0),
  };
}

/* ---------------------------------------------------------------- images */

const loadImage = (file: File) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file could not be decoded as an image."));
    };
    image.src = url;
  });

const toBlob = (canvas: HTMLCanvasElement, mime: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(`This browser cannot write ${mime}.`))),
      mime,
      quality,
    );
  });

async function encodeImage(file: File, ext: string, quality: number): Promise<Blob> {
  const image = await loadImage(file);
  const naturalW = image.naturalWidth || image.width || 1024;
  const naturalH = image.naturalHeight || image.height || 1024;
  const limit = ext === "ico" ? 256 : 8192;
  const scale = Math.max(naturalW, naturalH) > limit ? limit / Math.max(naturalW, naturalH) : 1;
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser refused a 2D canvas.");

  const opaque = ext === "jpg" || ext === "bmp";
  if (opaque) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);

  switch (ext) {
    case "png":
      return toBlob(canvas, "image/png");
    case "jpg":
      return toBlob(canvas, "image/jpeg", clampQuality(quality));
    case "webp": {
      const blob = await toBlob(canvas, "image/webp", clampQuality(quality));
      if (blob.type !== "image/webp") {
        throw new ServerRequired("WebP", "This browser cannot encode WebP. Try Chrome, Edge or Firefox.");
      }
      return blob;
    }
    case "bmp":
      return encodeBmp(ctx.getImageData(0, 0, width, height));
    case "ico":
      return encodeIco(canvas);
    default:
      throw new ServerRequired(ext.toUpperCase(), `${ext.toUpperCase()} output needs the server encoder.`);
  }
}

const clampQuality = (value: number) => Math.min(1, Math.max(0.1, value));

function encodeBmp(image: ImageData): Blob {
  const { width, height, data } = image;
  const rowSize = Math.floor((24 * width + 31) / 32) * 4;
  const pixelBytes = rowSize * height;
  const buffer = new ArrayBuffer(54 + pixelBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  view.setUint8(0, 0x42);
  view.setUint8(1, 0x4d);
  view.setUint32(2, 54 + pixelBytes, true);
  view.setUint32(10, 54, true);

  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelBytes, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);

  for (let y = 0; y < height; y += 1) {
    const sourceRow = (height - 1 - y) * width * 4;
    let offset = 54 + y * rowSize;
    for (let x = 0; x < width; x += 1) {
      const i = sourceRow + x * 4;
      bytes[offset] = data[i + 2];
      bytes[offset + 1] = data[i + 1];
      bytes[offset + 2] = data[i];
      offset += 3;
    }
  }

  return new Blob([bytes], { type: "image/bmp" });
}

async function encodeIco(canvas: HTMLCanvasElement): Promise<Blob> {
  const png = new Uint8Array(await (await toBlob(canvas, "image/png")).arrayBuffer());
  const header = 6;
  const entry = 16;
  const buffer = new ArrayBuffer(header + entry + png.byteLength);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  view.setUint16(2, 1, true);
  view.setUint16(4, 1, true);
  bytes[6] = canvas.width >= 256 ? 0 : canvas.width;
  bytes[7] = canvas.height >= 256 ? 0 : canvas.height;
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, png.byteLength, true);
  view.setUint32(18, header + entry, true);
  bytes.set(png, header + entry);

  return new Blob([bytes], { type: "image/x-icon" });
}

function minifySvg(source: string): Blob {
  const out = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/>\s+</g, "><")
    .trim();
  return new Blob([out], { type: "image/svg+xml" });
}

/* ----------------------------------------------------------------- audio */

async function audioToWav(file: File): Promise<Blob> {
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) throw new Error("This browser has no Web Audio support.");

  const context = new AudioCtor();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error("This browser could not decode that audio file. MP3, WAV, M4A, OGG and FLAC usually work.");
  } finally {
    void context.close();
  }

  const channels = decoded.numberOfChannels;
  const frames = decoded.length;
  const sampleRate = decoded.sampleRate;
  const blockAlign = channels * 2;
  const dataBytes = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };

  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);

  const data = Array.from({ length: channels }, (_, c) => decoded.getChannelData(c));
  let offset = 44;
  for (let frame = 0; frame < frames; frame += 1) {
    for (let channel = 0; channel < channels; channel += 1) {
      const sample = Math.max(-1, Math.min(1, data[channel][frame]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: "audio/wav" });
}
