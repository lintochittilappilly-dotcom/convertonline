import { readFile } from "node:fs/promises";
import { extractPdfText, openPdf, pdfTitle } from "./codecs/pdfread";
import { readZip, writeZip, type ZipEntry } from "./codecs/zip";

const decoder = new TextDecoder("utf-8");
const encoder = new TextEncoder();

export const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const decodeEntities = (value: string) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num: string) => String.fromCodePoint(Number(num)))
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const toText = (markup: string) => decodeEntities(markup.replace(/<[^>]+>/g, ""));

export function paragraphsFrom(segments: string[]): string[] {
  return segments
    .map((segment) => toText(segment).replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);
}

export function htmlFrom(title: string, paragraphs: string[]): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body>
${paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n")}
</body>
</html>`;
}

const zipFile = (entries: ZipEntry[], name: string) =>
  entries.find((entry) => entry.name === name) ?? null;

function docxParagraphs(xml: string): string[] {
  return paragraphsFrom(
    xml
      .replace(/<w:tab\b[^>]*\/>/g, "\t")
      .replace(/<w:br\b[^>]*\/>/g, "\n")
      .split(/<\/w:p>/),
  );
}

export async function extractText(
  path: string,
  ext: string,
): Promise<{ text: string; html: string; title: string }> {
  const buffer = new Uint8Array(await readFile(path));
  let paragraphs: string[] = [];
  let title = "";

  if (ext === "docx") {
    const entries = readZip(buffer);
    const doc = zipFile(entries, "word/document.xml");
    if (!doc) throw new Error("That .docx has no word/document.xml inside it.");
    paragraphs = docxParagraphs(decoder.decode(doc.data));
    const core = zipFile(entries, "docProps/core.xml");
    if (core) {
      const match = decoder.decode(core.data).match(/<dc:title>([\s\S]*?)<\/dc:title>/i);
      if (match) title = toText(match[1]).trim();
    }
  } else if (ext === "odt") {
    const entries = readZip(buffer);
    const content = zipFile(entries, "content.xml");
    if (!content) throw new Error("That .odt has no content.xml inside it.");
    const xml = decoder.decode(content.data);
    paragraphs = paragraphsFrom(xml.split(/<\/text:(?:p|h)>/));
  } else if (ext === "pptx") {
    const entries = readZip(buffer);
    const slides = entries
      .filter((entry) => /^ppt\/slides\/slide\d+\.xml$/.test(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    paragraphs = slides.flatMap((slide) => paragraphsFrom(decoder.decode(slide.data).split(/<\/a:p>/)));
  } else if (ext === "epub") {
    const entries = readZip(buffer);
    const container = zipFile(entries, "META-INF/container.xml");
    let opfPath = entries.find((entry) => entry.name.endsWith(".opf"))?.name ?? "OEBPS/content.opf";
    if (container) {
      const match = decoder.decode(container.data).match(/full-path="([^"]+)"/);
      if (match) opfPath = match[1];
    }
    const opf = zipFile(entries, opfPath);
    if (opf) {
      const match = decoder.decode(opf.data).match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i);
      if (match) title = toText(match[1]).trim();
    }
    const docs = entries
      .filter((entry) => /\.x?html?$/i.test(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    paragraphs = docs.flatMap((doc) =>
      paragraphsFrom(decoder.decode(doc.data).split(/<\/(?:p|h[1-6]|div|li)>/)),
    );
  } else if (ext === "pdf") {
    const doc = openPdf(buffer);
    title = pdfTitle(doc);
    paragraphs = extractPdfText(doc)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } else if (ext === "fb2") {
    const xml = decoder.decode(buffer);
    const match = xml.match(/<book-title>([\s\S]*?)<\/book-title>/i);
    if (match) title = toText(match[1]).trim();
    paragraphs = paragraphsFrom(xml.split(/<\/p>/));
  } else if (ext === "html" || ext === "htm") {
    const markup = decoder.decode(buffer).replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
    const heading = markup.match(/<title>([\s\S]*?)<\/title>/i);
    if (heading) title = toText(heading[1]).trim();
    paragraphs = paragraphsFrom(markup.replace(/<br\s*\/?>/gi, "\n").split(/<\/(?:p|div|h[1-6]|li|tr)>/));
  } else if (ext === "rtf") {
    const raw = decoder.decode(buffer)
      .replace(/\\'([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\par[d]?/g, "\n")
      .replace(/\{\\\*?[^{}]*\}/g, "")
      .replace(/\\[a-z]+-?\d*\s?/gi, "");
    paragraphs = raw
      .split("\n")
      .map((line) => line.replace(/[{}]/g, "").trim())
      .filter(Boolean);
  } else {
    const raw = decoder.decode(buffer);
    paragraphs = raw
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trimEnd())
      .filter((line, index, all) => line.length > 0 || all[index - 1]);
  }

  const text = paragraphs.join("\n").trim();
  return { text, html: htmlFrom(title || "Document", paragraphs), title: title || "Document" };
}

export function buildEpub(title: string, paragraphs: string[]): Uint8Array {
  const safeTitle = title.trim() || "Document";
  const chapterSize = 120;
  const chapters: string[][] = [];
  for (let i = 0; i < paragraphs.length; i += chapterSize) {
    chapters.push(paragraphs.slice(i, i + chapterSize));
  }
  if (chapters.length === 0) chapters.push(["This document was empty."]);

  const chapterFiles: ZipEntry[] = chapters.map((lines, index) => ({
    name: `OEBPS/chapter-${index + 1}.xhtml`,
    data: encoder.encode(`<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head><meta charset="utf-8"/><title>${escapeHtml(safeTitle)} — ${index + 1}</title></head>
<body>
<h1>${index === 0 ? escapeHtml(safeTitle) : `Chapter ${index + 1}`}</h1>
${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("\n")}
</body>
</html>`),
  }));

  const manifest = chapterFiles
    .map(
      (file, index) =>
        `<item id="ch${index + 1}" href="${file.name.replace("OEBPS/", "")}" media-type="application/xhtml+xml"/>`,
    )
    .join("\n    ");

  const spine = chapterFiles.map((_, index) => `<itemref idref="ch${index + 1}"/>`).join("\n    ");

  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:${crypto.randomUUID()}</dc:identifier>
    <dc:title>${escapeHtml(safeTitle)}</dc:title>
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    ${manifest}
  </manifest>
  <spine>
    ${spine}
  </spine>
</package>`;

  const nav = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en">
<head><meta charset="utf-8"/><title>Contents</title></head>
<body>
<nav epub:type="toc" id="toc">
<h1>Contents</h1>
<ol>
${chapterFiles.map((_, index) => `<li><a href="chapter-${index + 1}.xhtml">Chapter ${index + 1}</a></li>`).join("\n")}
</ol>
</nav>
</body>
</html>`;

  return writeZip([
    { name: "mimetype", data: encoder.encode("application/epub+zip"), store: true },
    {
      name: "META-INF/container.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`),
    },
    { name: "OEBPS/content.opf", data: encoder.encode(opf) },
    { name: "OEBPS/nav.xhtml", data: encoder.encode(nav) },
    ...chapterFiles,
  ]);
}
