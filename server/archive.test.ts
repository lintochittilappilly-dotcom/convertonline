import { expect, test } from "bun:test";
import { gzip, gunzip, readTar, writeTar } from "./codecs/tar";
import { readZip, writeZip } from "./codecs/zip";
import { MAX_UNPACKED } from "./limits";

/**
 * The cap as the refusal states it, built from the constant itself: a message
 * that hardcodes a size, or a constant that moves without it, fails these tests.
 */
const cap = `${Math.round(MAX_UNPACKED / (1024 * 1024))} MB`;

const entry = { name: "notes.txt", data: new TextEncoder().encode("hello archive\n") };

/** Rewrite the uncompressed size the central directory reports for the first entry. */
function forgeCentralSize(zip: Uint8Array, size: number): Uint8Array {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let eocd = zip.length - 22;
  while (eocd >= 0 && view.getUint32(eocd, true) !== 0x06054b50) eocd -= 1;
  const central = view.getUint32(eocd + 16, true);
  view.setUint32(central + 24, size, true);
  return zip;
}

test("a ZIP whose directory claims past the cap is refused before inflating", () => {
  // The entry itself is a handful of bytes: only the forged size is large.
  const zip = forgeCentralSize(writeZip([entry]), MAX_UNPACKED + 1);
  expect(() => readZip(zip)).toThrow(cap);
});

test("a gzip trailer past the cap is refused before decompressing", () => {
  const stream = gzip(writeTar([entry]));
  new DataView(stream.buffer, stream.byteOffset, stream.byteLength).setUint32(
    stream.length - 4,
    MAX_UNPACKED + 1,
    true,
  );
  expect(() => gunzip(stream)).toThrow(cap);
});

test("the same archives read normally while their sizes are honest", () => {
  expect(readZip(writeZip([entry])).map((item) => item.name)).toEqual(["notes.txt"]);
  expect(readTar(gunzip(gzip(writeTar([entry])))).map((item) => item.name)).toEqual(["notes.txt"]);
});
