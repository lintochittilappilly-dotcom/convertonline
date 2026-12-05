/**
 * Page assembly through the same MuPDF build that reads and rasterises PDFs.
 * Pages are grafted between documents, so their content, fonts and images are
 * carried across without being re-encoded.
 */
import * as mupdf from "mupdf";
import type { PdfDocument } from "./pdfread";

const pdfOf = (doc: PdfDocument) => {
  const pdf = doc.asPDF();
  if (!pdf) throw new Error("That file could not be edited as a PDF.");
  return pdf;
};

/** Every page of every document, in the order the documents were given. */
export function mergePdfs(docs: PdfDocument[]): Uint8Array {
  const out = new mupdf.PDFDocument();
  let at = 0;
  for (const doc of docs) {
    const pdf = pdfOf(doc);
    const count = pdf.countPages();
    for (let index = 0; index < count; index += 1) {
      out.graftPage(at, pdf, index);
      at += 1;
    }
  }
  if (at === 0) throw new Error("Those PDFs have no pages to merge.");
  return out.saveToBuffer("compress").asUint8Array();
}

/** One single-page PDF per page, in document order. */
export function splitPdfPages(doc: PdfDocument): Uint8Array[] {
  const pdf = pdfOf(doc);
  const count = pdf.countPages();
  const pages: Uint8Array[] = [];
  for (let index = 0; index < count; index += 1) {
    const single = new mupdf.PDFDocument();
    single.graftPage(0, pdf, index);
    pages.push(single.saveToBuffer("compress").asUint8Array());
  }
  return pages;
}
