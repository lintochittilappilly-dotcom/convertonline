import { afterAll, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mergePdfs, splitPdfPages } from "./codecs/pdfpages";
import { openPdf } from "./codecs/pdfread";
import { readZip } from "./codecs/zip";
import { convert, type ConvertInput } from "./convert";

/**
 * A minimal PDF with one page per width, so a page's position is readable from
 * the MediaBox of the output without depending on an encoder or fixture files.
 */
function makePdf(widths: number[]): Uint8Array {
  const kids = widths.map((_, index) => `${3 + index} 0 R`).join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${widths.length} >>`,
    ...widths.map((width) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} 100] >>`),
  ];

  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    body += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(body);
}

const pageWidths = (bytes: Uint8Array): number[] => {
  const doc = openPdf(bytes);
  const widths: number[] = [];
  for (let index = 0; index < doc.countPages(); index += 1) {
    const [x0, , x1] = doc.loadPage(index).getBounds();
    widths.push(Math.round(x1 - x0));
  }
  return widths;
};

const root = await mkdtemp(join(tmpdir(), "cof-pdf-test-"));
let serial = 0;

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

async function fixture(name: string, bytes: Uint8Array): Promise<ConvertInput> {
  const path = join(root, `${(serial += 1)}-${name}`);
  await writeFile(path, bytes);
  return { path, name, ext: name.split(".").pop() ?? "bin", size: bytes.length };
}

/** Run one PDF-page conversion in a throwaway directory and read its output. */
async function convertPdf(files: ConvertInput[], target: string) {
  const workDir = await mkdtemp(join(root, "work-"));
  try {
    const result = await convert(files[0], "pdf", target, 0.82, workDir, files.slice(1));
    return { name: result.name, bytes: new Uint8Array(await readFile(result.path)) };
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

test("merge keeps every page in document order", () => {
  const merged = mergePdfs([openPdf(makePdf([101, 102, 103])), openPdf(makePdf([201, 202]))]);
  expect(pageWidths(merged)).toEqual([101, 102, 103, 201, 202]);
});

test("split returns one single-page PDF per page, in document order", () => {
  const parts = splitPdfPages(openPdf(makePdf([101, 102, 103])));
  expect(parts).toHaveLength(3);
  expect(parts.map(pageWidths)).toEqual([[101], [102], [103]]);
});

test("merge names the output and follows the file order it is given", async () => {
  const first = await fixture("page-a.pdf", makePdf([101, 102, 103]));
  const second = await fixture("page-b.pdf", makePdf([201, 202]));
  const { name, bytes } = await convertPdf([first, second], "merge-pdf");
  expect(name).toBe("page-a-merged.pdf");
  expect(pageWidths(bytes)).toEqual([101, 102, 103, 201, 202]);

  const reversed = await convertPdf([second, first], "merge-pdf");
  expect(reversed.name).toBe("page-b-merged.pdf");
  expect(pageWidths(reversed.bytes)).toEqual([201, 202, 101, 102, 103]);
});

test("split packages one single-page PDF per page into a ZIP", async () => {
  const input = await fixture("page-a.pdf", makePdf([101, 102, 103]));
  const { name, bytes } = await convertPdf([input], "split-pdf");
  expect(name).toBe("page-a-pages.zip");

  const entries = readZip(bytes);
  expect(entries.map((entry) => entry.name)).toEqual([
    "page-a-page-01.pdf",
    "page-a-page-02.pdf",
    "page-a-page-03.pdf",
  ]);
  expect(entries.map((entry) => pageWidths(entry.data))).toEqual([[101], [102], [103]]);
});

test("split leaves a one-page PDF as a single file", async () => {
  const input = await fixture("single.pdf", makePdf([301]));
  const { name, bytes } = await convertPdf([input], "split-pdf");
  expect(name).toBe("single-page-1.pdf");
  expect(pageWidths(bytes)).toEqual([301]);
});

test("a multi-page rasterise names the ZIP for the image format it holds", async () => {
  const input = await fixture("page-r.pdf", makePdf([101, 102]));

  const jpg = await convertPdf([input], "pdf-to-jpg");
  expect(jpg.name).toBe("page-r-jpg-pages.zip");
  const jpgEntries = readZip(jpg.bytes);
  expect(jpgEntries.map((entry) => entry.name)).toEqual(["page-r-01.jpg", "page-r-02.jpg"]);
  for (const entry of jpgEntries) {
    expect([entry.data[0], entry.data[1]]).toEqual([0xff, 0xd8]);
  }

  const png = await convertPdf([input], "pdf-to-png");
  expect(png.name).toBe("page-r-png-pages.zip");
  const pngEntries = readZip(png.bytes);
  expect(pngEntries.map((entry) => entry.name)).toEqual(["page-r-01.png", "page-r-02.png"]);
  for (const entry of pngEntries) {
    expect(Array.from(entry.data.subarray(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }
});

test("merge refuses a single file", async () => {
  const input = await fixture("one.pdf", makePdf([101]));
  await expect(convertPdf([input], "merge-pdf")).rejects.toThrow("at least two");
});

test("merge refuses a file that is not a PDF", async () => {
  const pdf = await fixture("good.pdf", makePdf([101, 102]));
  const text = await fixture("notes.txt", new TextEncoder().encode("not a pdf"));
  await expect(convertPdf([pdf, text], "merge-pdf")).rejects.toThrow("only accepts PDF files");
});

test("split refuses a file that is not a PDF", async () => {
  const text = await fixture("notes.txt", new TextEncoder().encode("not a pdf"));
  await expect(convertPdf([text], "split-pdf")).rejects.toThrow("not a PDF");
});

test("merge refuses more than twenty files", async () => {
  const first = await fixture("many-1.pdf", makePdf([101]));
  const second = await fixture("many-2.pdf", makePdf([102]));
  const files = [first, ...Array.from({ length: 20 }, () => second)];
  await expect(convertPdf(files, "merge-pdf")).rejects.toThrow("up to 20");
});

test("split refuses a document with more than five hundred pages", async () => {
  const huge = await fixture("huge.pdf", makePdf(Array.from({ length: 501 }, () => 100)));
  await expect(convertPdf([huge], "split-pdf")).rejects.toThrow("splits up to 500");
});
