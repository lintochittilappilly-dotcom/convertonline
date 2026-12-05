/**
 * PDF reading through MuPDF (WASM), which ships with the server, so text
 * extraction and page rasterising work without Ghostscript or Poppler.
 */
import * as mupdf from "mupdf";

export type PdfDocument = mupdf.Document;
export type RenderedPage = { data: Uint8Array; ext: "jpg" | "png"; width: number; height: number };

const MAX_PIXELS = 40_000_000;

export function openPdf(bytes: Uint8Array): PdfDocument {
  let doc: PdfDocument;
  try {
    doc = mupdf.Document.openDocument(bytes, "application/pdf");
  } catch {
    throw new Error("That file could not be opened as a PDF — it may be damaged or encrypted.");
  }
  if (doc.needsPassword()) throw new Error("That PDF is password-protected, so its pages cannot be read here.");
  return doc;
}

export const pdfPageCount = (doc: PdfDocument) => doc.countPages();

export function pdfTitle(doc: PdfDocument): string {
  try {
    return (doc.getMetaData("info:Title") ?? "").trim();
  } catch {
    return "";
  }
}

export function extractPdfText(doc: PdfDocument): string {
  const pages: string[] = [];
  const count = doc.countPages();
  for (let index = 0; index < count; index += 1) {
    const text = doc.loadPage(index).toStructuredText("preserve-whitespace").asText().trim();
    if (text) pages.push(text);
  }
  return pages.join("\n\n");
}

export function renderPdfPage(
  doc: PdfDocument,
  index: number,
  dpi: number,
  format: "jpg" | "png",
  maxSide?: number,
): RenderedPage {
  const page = doc.loadPage(index);
  const [x0, y0, x1, y1] = page.getBounds();
  const width = Math.max(1, x1 - x0);
  const height = Math.max(1, y1 - y0);
  const ceiling = Math.sqrt(MAX_PIXELS / (width * height));
  const sideCap = maxSide ? maxSide / Math.max(width, height) : Number.POSITIVE_INFINITY;
  const scale = Math.max(0.1, Math.min(dpi / 72, ceiling, sideCap));

  const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false, false);
  const data =
    format === "png"
      ? new Uint8Array(pixmap.asPNG())
      : new Uint8Array((pixmap as unknown as { asJPEG: (quality: number) => Uint8Array }).asJPEG(82));

  return { data, ext: format, width: pixmap.getWidth(), height: pixmap.getHeight() };
}
