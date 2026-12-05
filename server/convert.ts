import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { gzip, gunzip, readTar, writeTar } from "./codecs/tar";
import { imagesToPdf, jpegSize, textToPdf } from "./codecs/pdf";
import { mergePdfs, splitPdfPages } from "./codecs/pdfpages";
import { openPdf, pdfPageCount, renderPdfPage } from "./codecs/pdfread";
import { readZip, writeZip, type ZipEntry } from "./codecs/zip";
import { engine, ENGINE_NAMES, OutputTooLarge, run, type EngineName, type RunOptions } from "./engines";
import { MAX_UNPACKED, tooLarge } from "./limits";
import { buildEpub, extractText } from "./text";

export class Unavailable extends Error {
  constructor(
    readonly engine: string,
    message: string,
  ) {
    super(message);
    this.name = "Unavailable";
  }
}

export type ConvertInput = { path: string; name: string; ext: string; size: number };
export type ConvertResult = { path: string; name: string; mime: string };

const encoder = new TextEncoder();

const MIME: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  wmv: "video/x-ms-wmv",
  flv: "video/x-flv",
  mpg: "video/mpeg",
  ogv: "video/ogg",
  "3gp": "video/3gpp",
  "3g2": "video/3gpp2",
  mp3: "audio/mpeg",
  aac: "audio/aac",
  m4a: "audio/mp4",
  flac: "audio/flac",
  ogg: "audio/ogg",
  opus: "audio/opus",
  aiff: "audio/aiff",
  wav: "audio/wav",
  wma: "audio/x-ms-wma",
  zip: "application/zip",
  tar: "application/x-tar",
  "tar.gz": "application/gzip",
  "tar.bz2": "application/x-bzip2",
  "7z": "application/x-7z-compressed",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  tiff: "image/tiff",
  txt: "text/plain",
  html: "text/html",
  pdf: "application/pdf",
  epub: "application/epub+zip",
  mobi: "application/x-mobipocket-ebook",
  azw3: "application/vnd.amazon.ebook",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  odt: "application/vnd.oasis.opendocument.text",
  rtf: "application/rtf",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ppt: "application/vnd.ms-powerpoint",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const VIDEO_CODECS: Record<string, string[]> = {
  mp4: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  mov: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  mkv: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "128k"],
  webm: ["-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-cpu-used", "4", "-c:a", "libopus", "-b:a", "96k"],
  ogv: ["-c:v", "libtheora", "-q:v", "6", "-c:a", "libvorbis", "-q:a", "4"],
  avi: ["-c:v", "mpeg4", "-q:v", "5", "-c:a", "libmp3lame", "-b:a", "128k"],
  wmv: ["-c:v", "wmv2", "-b:v", "2M", "-c:a", "wmav2"],
  flv: ["-c:v", "flv", "-c:a", "libmp3lame", "-ar", "44100"],
  mpg: ["-c:v", "mpeg2video", "-q:v", "4", "-c:a", "mp2"],
  "3gp": ["-c:v", "libx264", "-profile:v", "baseline", "-level", "3.0", "-crf", "26", "-c:a", "aac", "-ar", "22050"],
  "3g2": ["-c:v", "libx264", "-profile:v", "baseline", "-level", "3.0", "-crf", "26", "-c:a", "aac", "-ar", "22050"],
};

/** Lossy targets get 192 kbps; FLAC and AIFF stay lossless. */
const AUDIO_CODECS: Record<string, string[]> = {
  mp3: ["-vn", "-c:a", "libmp3lame", "-b:a", "192k"],
  aac: ["-vn", "-c:a", "aac", "-b:a", "192k"],
  m4a: ["-vn", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
  flac: ["-vn", "-c:a", "flac", "-compression_level", "5"],
  ogg: ["-vn", "-c:a", "libvorbis", "-q:a", "5"],
  opus: ["-vn", "-c:a", "libopus", "-b:a", "128k"],
  aiff: ["-vn", "-c:a", "pcm_s16be"],
  wav: ["-vn", "-c:a", "pcm_s16le"],
  wma: ["-vn", "-c:a", "wmav2", "-b:a", "192k"],
};

const PRESET_CODECS = [
  "-vf", "scale='min(1280,iw)':-2",
  "-c:v", "libx264", "-preset", "veryfast", "-crf", "25",
  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart",
];

const TEXTUAL = new Set(["docx", "odt", "pptx", "txt", "md", "html", "htm", "rtf", "epub", "fb2", "pdf"]);

const baseName = (name: string) => basename(name).replace(/\.[^.]+$/, "") || "file";

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const lastError = (stderr: Buffer) =>
  stderr
    .toString()
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-2)
    .join(" ");

/**
 * Run FFmpeg on the uploaded file and return the produced bytes. Shared by
 * video, audio and the image-to-PDF path so the engine check and error
 * reporting stay identical everywhere.
 */
async function runFfmpeg(
  input: ConvertInput,
  args: string[],
  ext: string,
  workDir: string,
  messages: { needs: string; failure: string },
): Promise<Uint8Array> {
  const ffmpeg = await engine("ffmpeg");
  if (!ffmpeg.available || !ffmpeg.path) {
    throw new Unavailable("ffmpeg", `${messages.needs} needs FFmpeg on the server. ${ffmpeg.hint}`);
  }

  const outputPath = join(workDir, `output.${ext}`);
  const result = await run(ffmpeg.path, ["-y", "-i", input.path, ...args, outputPath]);
  if (result.code !== 0) {
    throw new Error(`${messages.failure}: ${lastError(result.stderr) || "unknown error"}`);
  }
  return new Uint8Array(await readFile(outputPath));
}

export async function convert(
  input: ConvertInput,
  category: string,
  target: string,
  quality: number,
  workDir: string,
  extras: ConvertInput[] = [],
): Promise<ConvertResult> {
  const write = async (ext: string, data: Uint8Array, name?: string): Promise<ConvertResult> => {
    const path = join(workDir, `output.${ext}`);
    await writeFile(path, data);
    return {
      path,
      name: name ?? `${baseName(input.name)}.${ext}`,
      mime: MIME[ext] ?? "application/octet-stream",
    };
  };

  if (category === "archive") return convertArchive(input, target, workDir, write);

  if (category === "image" || category === "bmp") return convertImage(input, target, workDir, write);

  if (category === "audio") return convertAudio(input, target, workDir, write);

  if (category === "video" || category === "compress-video" || category === "device" || category === "webservice") {
    return convertVideo(input, category, target, quality, workDir, write);
  }

  if (category === "document") return convertDocument(input, target, workDir, write);

  if (category === "ebook") return convertEbook(input, target, workDir, write);

  if (category === "pdf" || category === "compress-pdf") {
    return convertPdf(input, category, target, workDir, write, extras);
  }

  throw new Unavailable("server", `The ${category} converter is not wired to the server yet.`);
}

type Writer = (ext: string, data: Uint8Array, name?: string) => Promise<ConvertResult>;

/**
 * Image formats the browser cannot encode. Canvas writes PNG, JPG, WebP and the
 * hand-built BMP/ICO, so FFmpeg fills in the rest instead of refusing them.
 */
const IMAGE_ENCODERS: Record<string, string[]> = {
  gif: ["-frames:v", "1", "-filter_complex", "split[a][b];[a]palettegen[p];[b][p]paletteuse"],
  tiff: ["-frames:v", "1", "-c:v", "tiff", "-compression_algo", "lzw"],
  tga: ["-frames:v", "1", "-c:v", "targa"],
  wbmp: ["-frames:v", "1", "-c:v", "wbmp", "-pix_fmt", "monow"],
};

async function convertImage(
  input: ConvertInput,
  target: string,
  workDir: string,
  write: Writer,
): Promise<ConvertResult> {
  const args = IMAGE_ENCODERS[target];
  if (!args) {
    throw new Unavailable("server", `No encoder on this server writes ${target.toUpperCase()}.`);
  }
  const data = await runFfmpeg(input, args, target, workDir, {
    needs: `Writing ${target.toUpperCase()}`,
    failure: "FFmpeg could not encode that picture",
  });
  return write(target, data);
}

/** ---------------------------------------------------------- archives */

const startsWith = (buffer: Uint8Array, magic: number[]) =>
  magic.every((byte, index) => buffer[index] === byte);

/** ustar sits at offset 257, so a tar stream is identified without guessing. */
const isTar = (buffer: Uint8Array) => startsWith(buffer.subarray(257), [0x75, 0x73, 0x74, 0x61, 0x72]);

type ArchiveKind = "zip" | "gzip" | "bzip2" | "sevenZip" | "rar" | "tar" | "unknown";

function archiveKind(buffer: Uint8Array): ArchiveKind {
  if (isTar(buffer)) return "tar";
  if (startsWith(buffer, [0x50, 0x4b])) return "zip";
  if (startsWith(buffer, [0x1f, 0x8b])) return "gzip";
  if (startsWith(buffer, [0x42, 0x5a, 0x68])) return "bzip2";
  if (startsWith(buffer, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return "sevenZip";
  if (startsWith(buffer, [0x52, 0x61, 0x72, 0x21])) return "rar";
  return "unknown";
}

/** Entry names come from an untrusted archive, so keep them inside the job folder. */
function safeName(name: string): string | null {
  const parts = name
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..");
  return parts.length > 0 ? parts.join("/") : null;
}

async function readTree(root: string): Promise<ZipEntry[]> {
  const entries: ZipEntry[] = [];
  let total = 0;

  const walk = async (dir: string, prefix: string): Promise<void> => {
    for (const item of await readdir(dir, { withFileTypes: true })) {
      const name = prefix ? `${prefix}/${item.name}` : item.name;
      const path = join(dir, item.name);
      // Links are skipped rather than followed: an archive must not read outside itself.
      if (item.isSymbolicLink()) continue;
      if (item.isDirectory()) {
        await walk(path, name);
        continue;
      }
      if (!item.isFile()) continue;
      const data = new Uint8Array(await readFile(path));
      total += data.length;
      if (total > MAX_UNPACKED) throw tooLarge();
      entries.push({ name, data });
    }
  };

  await walk(root, "");
  return entries;
}

/** Run 7-Zip quietly and return what it printed, or say what went wrong. */
async function sevenZip(args: string[], options: RunOptions = {}): Promise<Buffer> {
  const status = await engine("sevenZip");
  if (!status.available || !status.path) {
    throw new Unavailable(
      "sevenZip",
      `Reading and building 7Z, RAR and TAR.BZ2 archives needs 7-Zip on the server. ${status.hint}`,
    );
  }

  try {
    const result = await run(status.path, ["-bd", ...args], options);
    if (result.code !== 0) {
      throw new Error(`7-Zip could not handle that archive: ${lastError(result.stderr) || "unknown error"}`);
    }
    return result.stdout;
  } catch (error) {
    if (error instanceof OutputTooLarge) throw tooLarge();
    throw error;
  }
}

/**
 * What 7-Zip says the archive would unpack to, read from its listing. Checked
 * before extraction so a compression bomb is refused instead of written out:
 * a 100 MB upload can expand to far more than the disk or the job can hold.
 */
async function listedSize(path: string): Promise<number> {
  // The empty -p makes an encrypted archive fail at once instead of prompting.
  const listing = (await sevenZip(["l", "-slt", "-p", path])).toString();
  let total = 0;
  // Blocks are blank-line separated, and only entry blocks carry a bare "Size =".
  for (const block of listing.split(/\r?\n\r?\n/)) {
    const size = block.match(/^Size = (\d+)$/m);
    if (size) total += Number(size[1]);
  }
  return total;
}

async function unpackWith7zip(path: string, workDir: string): Promise<ZipEntry[]> {
  const declared = await listedSize(path);
  if (declared > MAX_UNPACKED) {
    throw new Error(
      `That archive would write ${formatBytes(declared)} to disk, over the ${formatBytes(MAX_UNPACKED)} this service allows, so it was not unpacked.`,
    );
  }

  const dir = join(workDir, "unpacked");
  await mkdir(dir, { recursive: true });
  await sevenZip(["x", "-y", "-p", `-o${dir}`, path]);

  const entries = await readTree(dir);
  // A .tar.bz2 unpacks to the tar it wraps, so ship its contents instead.
  return entries.length === 1 && isTar(entries[0].data) ? readTar(entries[0].data) : entries;
}

/**
 * bzip2 stores no unpacked size, so a listing cannot cap it. The stream is
 * decompressed to memory under the same limit, and a bomb is cut off while it
 * grows rather than after 7-Zip has already written it to disk.
 */
async function unpackBzip2(input: ConvertInput): Promise<ZipEntry[]> {
  const inner = await sevenZip(["e", "-so", "-p", input.path], { maxStdout: MAX_UNPACKED });
  return isTar(inner) ? readTar(inner) : [{ name: baseName(input.name), data: new Uint8Array(inner) }];
}

async function packWith7zip(
  entries: ZipEntry[],
  target: "7z" | "tar.bz2",
  workDir: string,
): Promise<Uint8Array> {
  if (target === "tar.bz2") {
    // bzip2 wraps a tarball, so the tar is written first and compressed as one file.
    const tarball = join(workDir, "bundle.tar");
    await writeFile(tarball, writeTar(entries));
    await sevenZip(["a", "-tbzip2", join(workDir, "output.tar.bz2"), tarball], { cwd: workDir });
  } else {
    const dir = join(workDir, "repack");
    for (const entry of entries) {
      const name = safeName(entry.name);
      if (!name) continue;
      await mkdir(dirname(join(dir, name)), { recursive: true });
      await writeFile(join(dir, name), entry.data);
    }
    // Run inside the staging folder so entries keep their relative names.
    await sevenZip(["a", "-t7z", "-mx=5", join(workDir, "output.7z"), "."], { cwd: dir });
  }

  return new Uint8Array(await readFile(join(workDir, `output.${target}`)));
}

async function archiveEntries(input: ConvertInput, workDir: string): Promise<ZipEntry[]> {
  const buffer = new Uint8Array(await readFile(input.path));

  switch (archiveKind(buffer)) {
    case "zip":
      return readZip(buffer);
    case "tar":
      return readTar(buffer);
    case "gzip": {
      const inner = gunzip(buffer);
      return isTar(inner) ? readTar(inner) : [{ name: baseName(input.name), data: inner }];
    }
    case "bzip2":
      return unpackBzip2(input);
    case "unknown":
      throw new Error(
        "That file is not an archive this server can read. ZIP, 7Z, RAR, TAR, TAR.GZ and TAR.BZ2 are supported.",
      );
    default:
      return unpackWith7zip(input.path, workDir);
  }
}

async function convertArchive(
  input: ConvertInput,
  target: string,
  workDir: string,
  write: Writer,
): Promise<ConvertResult> {
  const entries = await archiveEntries(input, workDir);
  if (entries.length === 0) throw new Error("That archive is empty or uses an unsupported variant.");

  if (target === "zip") return write("zip", writeZip(entries));
  if (target === "tar") return write("tar", writeTar(entries));
  if (target === "tar.gz") return write("tar.gz", gzip(writeTar(entries)));
  if (target === "7z" || target === "tar.bz2") {
    return write(target, await packWith7zip(entries, target, workDir));
  }

  throw new Unavailable("server", `Unknown archive target: ${target}`);
}

function codecFor(category: string, target: string, quality: number): { ext: string; args: string[] } {
  if (category === "device" || category === "webservice") return { ext: "mp4", args: PRESET_CODECS };
  if (category === "compress-video") {
    const crf = Math.max(18, Math.min(35, Math.round(36 - quality * 20)));
    const ext = target === "webm" ? "webm" : "mp4";
    return {
      ext,
      args: ext === "webm"
        ? ["-c:v", "libvpx-vp9", "-crf", String(crf), "-b:v", "0", "-row-mt", "1", "-cpu-used", "4", "-c:a", "libopus", "-b:a", "96k"]
        : ["-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
    };
  }
  if (target === "mp3") {
    return { ext: "mp3", args: ["-vn", "-c:a", "libmp3lame", "-b:a", "192k"] };
  }
  const args = VIDEO_CODECS[target];
  if (!args) throw new Unavailable("server", `Unknown video target: ${target}`);
  return { ext: target, args };
}

async function convertVideo(
  input: ConvertInput,
  category: string,
  target: string,
  quality: number,
  workDir: string,
  write: Writer,
): Promise<ConvertResult> {
  const { ext, args } = codecFor(category, target, quality);
  const data = await runFfmpeg(input, args, ext, workDir, {
    needs: "Video conversion",
    failure: "FFmpeg could not convert that file",
  });
  return write(ext, data);
}

async function convertAudio(
  input: ConvertInput,
  target: string,
  workDir: string,
  write: Writer,
): Promise<ConvertResult> {
  const args = AUDIO_CODECS[target];
  if (!args) throw new Unavailable("server", `Unknown audio target: ${target}`);

  const data = await runFfmpeg(input, args, target, workDir, {
    needs: "Audio conversion",
    failure: "FFmpeg could not encode that audio",
  });
  return write(target, data);
}

async function convertDocument(
  input: ConvertInput,
  target: string,
  workDir: string,
  write: Writer,
): Promise<ConvertResult> {
  if (input.ext === "pdf" && target === "pdf") {
    throw new Error(
      "That file is already a PDF. Choose TXT or HTML to pull its text out, or use Compress Documents to make it smaller.",
    );
  }

  if ((target === "txt" || target === "html" || target === "pdf") && TEXTUAL.has(input.ext)) {
    const { text, html } = await extractText(input.path, input.ext);
    if (!text.trim()) throw new Error("No text could be extracted from that document.");
    if (target === "txt") return write("txt", encoder.encode(text));
    if (target === "html") return write("html", encoder.encode(html));
    return write("pdf", textToPdf(text));
  }

  const office = await engine("soffice");
  if (!office.available || !office.path) {
    throw new Unavailable(
      "soffice",
      `Converting .${input.ext} to ${target.toUpperCase()} needs LibreOffice on the server, because only text-based output from word-processing, slide, PDF and HTML files is built in. ${office.hint}`,
    );
  }

  // A profile inside the job directory keeps two conversions from sharing
  // LibreOffice's lock file, and is deleted with the rest of the job.
  const profile = join(workDir, "lo-profile");
  await mkdir(profile, { recursive: true });
  const result = await run(office.path, [
    "--headless",
    "--norestore",
    "--nolockcheck",
    "--nologo",
    `-env:UserInstallation=file://${profile}`,
    "--convert-to",
    target,
    "--outdir",
    workDir,
    input.path,
  ]);
  if (result.code !== 0) {
    throw new Error(`LibreOffice could not convert that file: ${lastError(result.stderr) || "unknown error"}`);
  }
  const inputName = basename(input.path);
  const produced = (await readdir(workDir)).find(
    (file) => file.endsWith(`.${target}`) && file !== inputName,
  );
  if (!produced) throw new Error(`LibreOffice finished but produced no .${target} file.`);
  return write(target, new Uint8Array(await readFile(join(workDir, produced))));
}

async function convertEbook(
  input: ConvertInput,
  target: string,
  workDir: string,
  write: Writer,
): Promise<ConvertResult> {
  if (input.ext === "pdf" && target === "pdf") {
    throw new Error(
      "That file is already a PDF. Choose EPUB, TXT or HTML to rebuild it, or use Compress Documents to make it smaller.",
    );
  }

  // Anything the bundled parsers can read is rebuilt here; a Kindle or Palm
  // ebook (MOBI, AZW3, LIT, LRF, PDB, TCR) has to go through Calibre.
  const readable = TEXTUAL.has(input.ext);

  if (readable && target === "epub") {
    const { text, title } = await extractText(input.path, input.ext);
    if (!text.trim()) throw new Error("No text could be extracted from that ebook.");
    return write("epub", buildEpub(title, text.split("\n").filter((line) => line.trim())));
  }

  if (readable && (target === "txt" || target === "html" || target === "pdf")) {
    const { text, html } = await extractText(input.path, input.ext);
    if (!text.trim()) throw new Error("No text could be extracted from that ebook.");
    if (target === "txt") return write("txt", encoder.encode(text));
    if (target === "html") return write("html", encoder.encode(html));
    return write("pdf", textToPdf(text));
  }

  const calibre = await engine("calibre");
  if (!calibre.available || !calibre.path) {
    throw new Unavailable(
      "calibre",
      `Converting .${input.ext} to ${target.toUpperCase()} needs Calibre on the server. ${calibre.hint}`,
    );
  }

  const outputPath = join(workDir, `output.${target}`);
  const result = await run(calibre.path, [input.path, outputPath]);
  if (result.code !== 0) {
    throw new Error(`Calibre could not convert that ebook: ${lastError(result.stderr) || "unknown error"}`);
  }
  return write(target, new Uint8Array(await readFile(outputPath)));
}

async function convertPdf(
  input: ConvertInput,
  category: string,
  target: string,
  workDir: string,
  write: Writer,
  extras: ConvertInput[] = [],
): Promise<ConvertResult> {
  if (target === "images-to-pdf") {
    const jpeg = await runFfmpeg(input, ["-frames:v", "1", "-q:v", "3"], "jpg", workDir, {
      needs: "Building a PDF from images",
      failure: "That image could not be decoded",
    });
    const size = jpegSize(jpeg);
    if (!size) throw new Error("The image was converted but its dimensions could not be read.");
    return write("pdf", imagesToPdf([{ jpeg, width: size.width, height: size.height }]));
  }

  if (target === "merge-pdf") {
    const files = [input, ...extras];
    if (files.some((file) => file.ext !== "pdf")) {
      throw new Error("Merging only accepts PDF files.");
    }
    if (files.length < 2) {
      throw new Error("Merging needs at least two PDFs. Add another file, then convert.");
    }
    if (files.length > 20) {
      throw new Error(`This build merges up to 20 PDFs at a time; ${files.length} were added.`);
    }

    const docs = await Promise.all(
      files.map(async (file) => openPdf(new Uint8Array(await readFile(file.path)))),
    );
    const merged = mergePdfs(docs);
    return write("pdf", merged, `${baseName(input.name)}-merged.pdf`);
  }

  if (target === "split-pdf") {
    if (input.ext !== "pdf") throw new Error("That file is not a PDF.");

    const doc = openPdf(new Uint8Array(await readFile(input.path)));
    const count = pdfPageCount(doc);
    if (count === 0) throw new Error("That PDF has no pages.");
    if (count > 500) {
      throw new Error(`That PDF has ${count} pages, and this build splits up to 500 at a time.`);
    }

    const stem = baseName(input.name);
    const pages = splitPdfPages(doc);
    if (pages.length === 1) return write("pdf", pages[0], `${stem}-page-1.pdf`);

    const entries: ZipEntry[] = pages.map((data, index) => ({
      name: `${stem}-page-${String(index + 1).padStart(2, "0")}.pdf`,
      data,
    }));
    return write("zip", writeZip(entries), `${stem}-pages.zip`);
  }

  if (input.ext !== "pdf") throw new Error("That file is not a PDF.");

  const doc = openPdf(new Uint8Array(await readFile(input.path)));
  const count = pdfPageCount(doc);
  if (count === 0) throw new Error("That PDF has no pages.");

  if (category === "compress-pdf") return compressPdf(input, doc, count, write);

  if (count > 100) {
    throw new Error(`That PDF has ${count} pages, and this build renders up to 100 at a time.`);
  }

  const format = target === "pdf-to-png" ? "png" : "jpg";
  const stem = baseName(input.name);

  if (count === 1) return write(format, renderPdfPage(doc, 0, 150, format).data);

  const entries: ZipEntry[] = [];
  for (let index = 0; index < count; index += 1) {
    const page = renderPdfPage(doc, index, 150, format);
    entries.push({ name: `${stem}-${String(index + 1).padStart(2, "0")}.${format}`, data: page.data });
  }
  // The output is a ZIP of page images, so the name says which image format it
  // holds instead of looking like a ZIP straight out of the PDF.
  return write("zip", writeZip(entries), `${stem}-${format}-pages.zip`);
}

async function compressPdf(
  input: ConvertInput,
  doc: ReturnType<typeof openPdf>,
  count: number,
  write: Writer,
): Promise<ConvertResult> {
  if (count > 60) {
    throw new Error(`That PDF has ${count} pages, and this build compresses up to 60 at a time.`);
  }

  const images: { jpeg: Uint8Array; width: number; height: number }[] = [];
  for (let index = 0; index < count; index += 1) {
    const page = renderPdfPage(doc, index, 110, "jpg", 1600);
    images.push({ jpeg: page.data, width: page.width, height: page.height });
  }

  const flattened = imagesToPdf(images);
  if (flattened.length >= input.size) {
    throw new Error(
      `Re-rendering this PDF at 110 dpi produced ${formatBytes(flattened.length)}, no smaller than the original ${formatBytes(input.size)}, so it was left untouched.`,
    );
  }
  return write("pdf", flattened);
}

/* --------------------------------------------------------- capabilities */

/**
 * Which output targets need which binary. Kept beside the dispatch code so
 * `/api/capabilities` and the converters cannot disagree about what this
 * install can actually do. Merge, split and rasterise run on the bundled
 * MuPDF engine, so they never appear here.
 */
const NEEDS: { category: string; targets: string[] | "*"; engine: EngineName }[] = [
  { category: "audio", targets: Object.keys(AUDIO_CODECS), engine: "ffmpeg" },
  { category: "video", targets: [...Object.keys(VIDEO_CODECS), "mp3"], engine: "ffmpeg" },
  { category: "compress-video", targets: ["mp4", "webm"], engine: "ffmpeg" },
  { category: "device", targets: "*", engine: "ffmpeg" },
  { category: "webservice", targets: "*", engine: "ffmpeg" },
  { category: "pdf", targets: ["images-to-pdf"], engine: "ffmpeg" },
  { category: "document", targets: ["docx", "doc", "odt", "rtf", "pptx", "ppt", "xlsx"], engine: "soffice" },
  { category: "ebook", targets: ["mobi", "azw3", "fb2", "lit", "lrf", "pdb", "tcr"], engine: "calibre" },
  { category: "archive", targets: ["7z", "tar.bz2"], engine: "sevenZip" },
];

/** Targets this build never encodes, whatever engines are installed. */
const NO_ENCODER: { category: string; targets: string[]; reason: string }[] = [
  {
    category: "image",
    targets: ["svg", "eps"],
    reason:
      "SVG is vector artwork and EPS is a print format; no encoder on this server can write them. PNG, JPG and WebP all work.",
  },
];

/**
 * Targets the UI runs in the browser, so no missing engine can block them.
 * WAV is encoded by Web Audio in the tab even though FFmpeg can also do it.
 */
const CLIENT_ONLY = new Set(["audio:wav"]);

/**
 * `category:target` (or `category:*`) to the reason it cannot run here, which
 * the UI uses to mark targets before a file is uploaded.
 */
export async function unavailableTargets(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};

  for (const entry of NO_ENCODER) {
    for (const target of entry.targets) out[`${entry.category}:${target}`] = entry.reason;
  }

  const missing = new Map<EngineName, string>();
  for (const key of ENGINE_NAMES) {
    const status = await engine(key);
    if (!status.available) missing.set(key, `${status.label} is not installed on the conversion server.`);
  }

  for (const need of NEEDS) {
    const reason = missing.get(need.engine);
    if (!reason) continue;
    const keys =
      need.targets === "*"
        ? [`${need.category}:*`]
        : need.targets.map((target) => `${need.category}:${target}`);
    for (const key of keys) {
      if (!CLIENT_ONLY.has(key)) out[key] = reason;
    }
  }

  return out;
}
