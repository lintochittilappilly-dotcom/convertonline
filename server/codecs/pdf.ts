/**
 * Minimal PDF writer: JPEG pages (DCTDecode) and simple text pages.
 * Enough to produce a valid, readable PDF without a rendering library.
 */

type PdfObject = { id: number; body: Uint8Array | string };

const encoder = new TextEncoder();

const bytesOf = (value: string | Uint8Array) =>
  typeof value === "string" ? encoder.encode(value) : value;

function assemble(objects: PdfObject[], rootId: number): Uint8Array {
  const parts: Uint8Array[] = [encoder.encode("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n")];
  const offsets = new Map<number, number>();
  let cursor = parts[0].length;

  for (const object of objects) {
    offsets.set(object.id, cursor);
    const body = bytesOf(object.body);
    const head = encoder.encode(`${object.id} 0 obj\n`);
    const tail = encoder.encode("\nendobj\n");
    parts.push(head, body, tail);
    cursor += head.length + body.length + tail.length;
  }

  const xrefStart = cursor;
  const maxId = objects.reduce((max, object) => Math.max(max, object.id), 0);
  const rows: string[] = [];
  for (let id = 1; id <= maxId; id += 1) {
    const offset = offsets.get(id);
    rows.push(
      offset === undefined
        ? "0000000000 65535 f \n"
        : `${String(offset).padStart(10, "0")} 00000 n \n`,
    );
  }
  const xref = encoder.encode(
    `xref\n0 ${maxId + 1}\n0000000000 65535 f \n${rows.join("")}trailer\n<< /Size ${
      maxId + 1
    } /Root ${rootId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
  );
  parts.push(xref);

  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export function jpegSize(buf: Uint8Array): { width: number; height: number } | null {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    const length = (buf[offset + 2] << 8) | buf[offset + 3];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return {
        height: (buf[offset + 5] << 8) | buf[offset + 6],
        width: (buf[offset + 7] << 8) | buf[offset + 8],
      };
    }
    offset += 2 + length;
  }
  return null;
}

export function imagesToPdf(images: { jpeg: Uint8Array; width: number; height: number }[]): Uint8Array {
  const objects: PdfObject[] = [];
  const catalogId = 1;
  const pagesId = 2;
  const kids: number[] = [];
  let next = 3;

  objects.push({ id: catalogId, body: `<< /Type /Catalog /Pages ${pagesId} 0 R >>` });

  const pageObjects: PdfObject[] = [];

  for (const image of images) {
    const pageId = next;
    const imageId = next + 1;
    const contentId = next + 2;
    next += 3;
    kids.push(pageId);

    const chunk = new Uint8Array(image.jpeg);
    const head = encoder.encode(
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${chunk.length} >>\nstream\n`,
    );
    const tail = encoder.encode("\nendstream");
    const stream = new Uint8Array(head.length + chunk.length + tail.length);
    stream.set(head, 0);
    stream.set(chunk, head.length);
    stream.set(tail, head.length + chunk.length);

    pageObjects.push(
      { id: imageId, body: stream },
      {
        id: pageId,
        body: `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${image.width} ${image.height}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      },
      {
        id: contentId,
        body: `<< /Length ${`q\n${image.width} 0 0 ${image.height} 0 0 cm\n/Im0 Do\nQ`.length} >>\nstream\nq\n${image.width} 0 0 ${image.height} 0 0 cm\n/Im0 Do\nQ\nendstream`,
      },
    );
  }

  objects.push({
    id: pagesId,
    body: `<< /Type /Pages /Kids [${kids.map((id) => `${id} 0 R`).join(" ")}] /Count ${kids.length} >>`,
  });
  objects.push(...pageObjects);

  return assemble(objects, catalogId);
}

export function textToPdf(text: string): Uint8Array {
  const width = 595;
  const height = 842;
  const margin = 56;
  const lineHeight = 15;
  const fontSize = 11;
  const maxChars = 92;
  const linesPerPage = Math.floor((height - margin * 2) / lineHeight);

  const wrap = (line: string) => {
    const out: string[] = [];
    let rest = line.replace(/\t/g, "    ");
    while (rest.length > maxChars) {
      let cut = rest.lastIndexOf(" ", maxChars);
      if (cut < maxChars * 0.5) cut = maxChars;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).trimStart();
    }
    out.push(rest);
    return out;
  };

  const allLines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .flatMap(wrap);

  const pages: string[][] = [];
  for (let i = 0; i < Math.max(1, allLines.length); i += linesPerPage) {
    pages.push(allLines.slice(i, i + linesPerPage));
  }

  const escape = (value: string) =>
    value
      .replace(/[\\()]/g, (char) => `\\${char}`)
      .replace(/[^\x20-\x7e]/g, "?");

  const objects: PdfObject[] = [];
  const catalogId = 1;
  const pagesId = 2;
  const fontId = 3;
  let next = 4;
  const kids: number[] = [];
  const pageObjects: PdfObject[] = [];

  objects.push(
    { id: catalogId, body: `<< /Type /Catalog /Pages ${pagesId} 0 R >>` },
    { id: fontId, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>" },
  );

  for (const lines of pages) {
    const pageId = next;
    const contentId = next + 1;
    next += 2;
    kids.push(pageId);

    const body = lines
      .map((line, lineIndex) => {
        const y = height - margin - (lineIndex + 1) * lineHeight;
        return `BT /F1 ${fontSize} Tf 1 0 0 1 ${margin} ${y.toFixed(2)} Tm (${escape(line)}) Tj ET`;
      })
      .join("\n");

    pageObjects.push(
      {
        id: pageId,
        body: `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
      },
      {
        id: contentId,
        body: `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
      },
    );
  }

  objects.push({
    id: pagesId,
    body: `<< /Type /Pages /Kids [${kids.map((id) => `${id} 0 R`).join(" ")}] /Count ${kids.length} >>`,
  });
  objects.push(...pageObjects);

  return assemble(objects, catalogId);
}
