import { gzipSync, gunzipSync } from "node:zlib";
import { MAX_UNPACKED, tooLarge } from "../limits";
import type { ZipEntry } from "./zip";

const BLOCK = 512;

type TarFile = { name: string; data: Uint8Array };

function header(name: string, size: number): Uint8Array {
  const out = new Uint8Array(BLOCK);
  const encoder = new TextEncoder();
  const put = (offset: number, value: string, length: number) => {
    out.set(encoder.encode(value).subarray(0, length), offset);
  };

  let base = name;
  let prefix = "";
  if (base.length > 100) {
    const cut = base.lastIndexOf("/", 155);
    if (cut > 0) {
      prefix = base.slice(0, cut);
      base = base.slice(cut + 1);
    } else {
      base = base.slice(0, 100);
    }
  }

  put(0, base, 100);
  put(100, "0000644\0", 8);
  put(108, "0000000\0", 8);
  put(116, "0000000\0", 8);
  put(124, `${size.toString(8).padStart(11, "0")}\0`, 12);
  put(136, `${Math.floor(Date.now() / 1000).toString(8).padStart(11, "0")}\0`, 12);
  out.fill(0x20, 148, 156);
  out[156] = 0x30;
  put(257, "ustar\0", 6);
  put(263, "00", 2);
  put(345, prefix, 155);

  let sum = 0;
  for (const byte of out) sum += byte;
  put(148, `${sum.toString(8).padStart(6, "0")}\0 `, 8);

  return out;
}

export function writeTar(files: TarFile[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const file of files) {
    parts.push(header(file.name, file.data.length), file.data);
    const padding = (BLOCK - (file.data.length % BLOCK)) % BLOCK;
    if (padding) parts.push(new Uint8Array(padding));
  }
  parts.push(new Uint8Array(BLOCK * 2));

  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of parts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

export function readTar(input: Uint8Array): ZipEntry[] {
  const decoder = new TextDecoder();
  const files: ZipEntry[] = [];
  let cursor = 0;
  let pendingName: string | null = null;

  while (cursor + BLOCK <= input.length) {
    const block = input.subarray(cursor, cursor + BLOCK);
    if (block.every((byte) => byte === 0)) break;

    const rawName = decoder.decode(block.subarray(0, 100)).replace(/\0.*$/, "");
    const prefix = decoder.decode(block.subarray(345, 500)).replace(/\0.*$/, "");
    const sizeText = decoder.decode(block.subarray(124, 136)).replace(/\0.*$/, "").trim();
    const size = sizeText ? parseInt(sizeText, 8) : 0;
    const type = String.fromCharCode(block[156] || 0x30);
    const dataStart = cursor + BLOCK;

    if (type === "L") {
      pendingName = decoder.decode(input.subarray(dataStart, dataStart + size)).replace(/\0.*$/, "");
    } else if (type === "x") {
      const pax = decoder.decode(input.subarray(dataStart, dataStart + size));
      const match = pax.match(/\d+ path=([^\n]+)\n/);
      if (match) pendingName = match[1];
    } else if (type === "0" || type === "7") {
      const name = pendingName ?? (prefix ? `${prefix}/${rawName}` : rawName);
      files.push({ name, data: new Uint8Array(input.subarray(dataStart, dataStart + size)) });
      pendingName = null;
    }

    cursor = dataStart + size + ((BLOCK - (size % BLOCK)) % BLOCK);
  }

  return files;
}

export const isGzip = (input: Uint8Array) => input[0] === 0x1f && input[1] === 0x8b;

/**
 * gzip's trailer records the unpacked size, so a bomb is refused before it is
 * decompressed. maxOutputLength is the backstop: that field is a 32-bit count,
 * so a stream over 4 GB wraps it and only the decode limit can catch it.
 */
export const gunzip = (input: Uint8Array) => {
  if (input.length < 18) throw new Error("That gzip file is too short to read.");
  const trailer = new DataView(input.buffer, input.byteOffset, input.byteLength);
  if (trailer.getUint32(input.length - 4, true) > MAX_UNPACKED) throw tooLarge();
  try {
    return new Uint8Array(gunzipSync(input, { maxOutputLength: MAX_UNPACKED }));
  } catch (error) {
    if (error instanceof RangeError) throw tooLarge();
    throw error;
  }
};

export const gzip = (input: Uint8Array) => new Uint8Array(gzipSync(input, { level: 6 }));
