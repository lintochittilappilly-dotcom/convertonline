/**
 * The conversion pairs people actually search for.
 *
 * Each entry is one landing page at `/<slug>` — its own title, description,
 * copy, FAQ, structured data and a converter already pointed at the right
 * target. `target` is the key the converter dispatches on (`targetKey`), which
 * is why PDF to Word is `docx` and PDF to JPG is `pdf-to-jpg`.
 */

export type Pair = {
  slug: string;
  from: string;
  to: string;
  /** the input extension, used only in copy */
  fromExt: string;
  /** the target key the converter selects */
  target: string;
  /** the category slug whose converter runs the job */
  category: string;
  title: string;
  description: string;
  lede: string;
  intro: string[];
  sections: { heading: string; body: string[] }[];
  facts: { label: string; value: string }[];
  steps: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  related: string[];
};

export const pairs: Pair[] = [
  {
    slug: "png-to-jpg",
    from: "PNG",
    to: "JPG",
    fromExt: "png",
    target: "jpg",
    category: "image",
    title: "PNG to JPG Converter — Free, No Upload",
    description:
      "Convert PNG to JPG in your browser. Pick the JPEG quality, flatten transparency onto white and download a photo-ready file without uploading it.",
    lede: "PNG keeps every pixel and the transparency, which is why screenshots and logos end up large. JPG discards what the eye will not miss and gives you a file small enough to email.",
    intro: [
      "The conversion happens in this tab: the picture is decoded by the browser's own image decoder and drawn onto a canvas, then encoded as a JPEG. Nothing is uploaded and nothing is queued.",
      "You can drop several PNGs at once — each one is converted and gets its own download link.",
    ],
    sections: [
      {
        heading: "What a JPEG keeps, and what it drops",
        body: [
          "PNG is lossless and carries an alpha channel. JPEG is neither: transparent pixels are filled with white, and the quality slider decides how much fine detail survives. The default sits at 82%, which is the usual sweet spot for photographs — high enough that the artefacts are hard to see, low enough to cut the file size substantially.",
          "Detailed sky, hair and fabric are where JPEG artefacts show first. If you can still see blocking at 82%, raise the slider; if the file is still too large, lower it and check the result before you publish.",
        ],
      },
      {
        heading: "When PNG is the better answer",
        body: [
          "Screenshots of text, logos, line art and anything with hard edges compress badly as JPEG, because the format smooths blocks around sharp transitions. Those files are often smaller as PNG, and always cleaner.",
          "If the place you are uploading accepts WebP, that keeps transparency and is usually smaller than PNG at the same visual quality — there is a PNG to WebP page for exactly that.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "In your browser — no upload" },
      { label: "Output", value: ".jpg (image/jpeg)" },
      { label: "Quality", value: "Lossy, slider from 10% to 100%" },
      { label: "Limit", value: "200 MB per file" },
    ],
    steps: [
      { title: "Drop the PNG", body: "Drag one or more files onto the dock, or click it to browse." },
      { title: "Set the quality", body: "82% is a good default for photographs. Lower means smaller." },
      { title: "Download", body: "Press Convert, then save the .jpg. The original is untouched." },
    ],
    faqs: [
      {
        q: "Does transparency survive the conversion?",
        a: "No. JPEG has no alpha channel, so transparent areas are filled with white before encoding. If the picture needs a transparent background, convert to WebP instead.",
      },
      {
        q: "Can the JPG come out larger than the PNG?",
        a: "Occasionally, with flat graphics and few colours that PNG already stores efficiently. Keep whichever file is smaller and looks right.",
      },
      {
        q: "Is my image uploaded anywhere?",
        a: "No. PNG to JPG is one of the conversions this site does entirely in your browser, so the file never touches the network.",
      },
    ],
    related: ["jpg-to-png", "png-to-webp", "jpg-to-webp"],
  },
  {
    slug: "jpg-to-png",
    from: "JPG",
    to: "PNG",
    fromExt: "jpg",
    target: "png",
    category: "image",
    title: "JPG to PNG Converter — Free and Lossless",
    description:
      "Turn JPG into PNG in your browser. PNG stores the pixels exactly, adds no new artefacts and opens in tools that refuse JPEG — no upload.",
    lede: "A JPEG has already thrown detail away, and converting it to PNG cannot bring that back. What PNG gives you is a lossless container that will not degrade again when the file is edited and re-saved.",
    intro: [
      "This runs in your browser: the JPEG is decoded and re-encoded as PNG on a canvas, so the pixels you started with are the pixels in the result. Nothing is uploaded.",
    ],
    sections: [
      {
        heading: "What actually changes",
        body: [
          "PNG is lossless, so the output keeps exactly the pixels the JPEG decoded to. No new compression artefacts are introduced, and repeated editing from this copy will not add more.",
          "The file almost always gets bigger — often several times bigger — because PNG is not throwing anything away. That is the trade you are making: size for stability.",
          "JPEG has no alpha channel, so the PNG comes out fully opaque. Nothing becomes transparent on its own; that would need a background removal step.",
        ],
      },
      {
        heading: "When this is the right move",
        body: [
          "Print workflows, older desktop software and a fair number of upload forms accept PNG and reject JPEG. Annotating a screenshot repeatedly, or archiving a copy before editing, is another good reason: everything after the first conversion is lossless.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "In your browser — no upload" },
      { label: "Output", value: ".png (image/png)" },
      { label: "Quality", value: "Lossless — no new artefacts" },
      { label: "Limit", value: "200 MB per file" },
    ],
    steps: [
      { title: "Drop the JPG", body: "One file or a folder's worth; they convert one after another." },
      { title: "Choose PNG", body: "It is already selected on this page." },
      { title: "Download", body: "Save the .png and keep the JPG if size matters more." },
    ],
    faqs: [
      {
        q: "Will the image get sharper or better?",
        a: "No. The detail JPEG discarded is gone for good. PNG only stops it degrading further from here.",
      },
      {
        q: "Why is the PNG so much larger?",
        a: "PNG stores every pixel without lossy compression. A photograph that was 400 KB as JPEG can easily be several megabytes as PNG.",
      },
      {
        q: "Can I get a transparent background?",
        a: "Not from a JPEG — it never had transparency to keep. You would need to remove the background first, then convert that result to PNG.",
      },
    ],
    related: ["png-to-jpg", "webp-to-jpg", "jpg-to-webp"],
  },
  {
    slug: "jpg-to-webp",
    from: "JPG",
    to: "WebP",
    fromExt: "jpg",
    target: "webp",
    category: "image",
    title: "JPG to WebP Converter — Smaller Files, Free",
    description:
      "Convert JPG to WebP in your browser for files often a quarter to a third smaller at the same visual quality. No upload, no queue, no watermark.",
    lede: "WebP is what most web pages should be serving: the same picture as JPEG at a noticeably smaller size, encoded in the tab you are looking at.",
    intro: [
      "The browser encodes WebP natively, so this conversion needs no server. Drop a JPEG, set the quality, and download the .webp — the file never leaves your machine.",
    ],
    sections: [
      {
        heading: "Why the file gets smaller",
        body: [
          "WebP's compression is roughly a generation ahead of JPEG's. At matched visual quality the WebP is usually between a quarter and a third smaller, which is a direct saving on every page view and every image in a newsletter.",
          "The quality slider works the same way it does for JPEG: 82% is the default and a sensible starting point. Lower values shrink further at the cost of visible softness around detail.",
        ],
      },
      {
        heading: "Check that your readers can open it",
        body: [
          "Every current browser handles WebP, and so do most chat apps and social platforms. Older desktop software does not: some Office versions, a number of CMS upload fields and a few print shops still expect JPG or PNG.",
          "If the file is going into one of those, keep the JPEG. If it is going onto a web page you control, WebP is the smaller, better choice.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "In your browser — no upload" },
      { label: "Output", value: ".webp (image/webp)" },
      { label: "Quality", value: "Lossy, slider from 10% to 100%" },
      { label: "Limit", value: "200 MB per file" },
    ],
    steps: [
      { title: "Drop the JPG", body: "Drag it onto the dock or click to browse." },
      { title: "Set the quality", body: "82% by default; compare against the original before publishing." },
      { title: "Download", body: "Save the .webp and use it in place of the JPEG." },
    ],
    faqs: [
      {
        q: "Does WebP support transparency?",
        a: "Yes, but a JPEG has none to carry over, so a JPG to WebP conversion stays fully opaque. Start from a PNG if you need an alpha channel.",
      },
      {
        q: "Which browsers can write WebP?",
        a: "Chrome, Edge, Firefox and current Safari. If yours cannot, the tool says so rather than handing you a file with the wrong format.",
      },
      {
        q: "Is WebP always smaller?",
        a: "Almost always for photographs. Flat graphics with few colours can buck the trend, so check the reported size after conversion.",
      },
    ],
    related: ["webp-to-jpg", "png-to-webp", "png-to-jpg"],
  },
  {
    slug: "webp-to-jpg",
    from: "WebP",
    to: "JPG",
    fromExt: "webp",
    target: "jpg",
    category: "image",
    title: "WebP to JPG Converter — Opens Anywhere",
    description:
      "Convert WebP to JPG in your browser so an image opens in Word, older editors and any upload form that still refuses WebP. No upload.",
    lede: "WebP is efficient and modern, and every so often a piece of software still refuses it. JPG is the picture format that opens everywhere, and turning one into the other takes a moment in this tab.",
    intro: [
      "The WebP is decoded and re-encoded as JPEG by your browser, locally. Nothing is uploaded, so a confidential screenshot stays on your machine.",
    ],
    sections: [
      {
        heading: "Why convert at all",
        body: [
          "Compatibility, almost always. Word documents, older Photoshop and Office versions, some print shops and a good number of CMS upload fields accept JPG or PNG and nothing else. Sites that serve WebP sometimes leave you holding a file that will not paste into the document it was meant for.",
        ],
      },
      {
        heading: "What it costs",
        body: [
          "JPEG is lossy, so this is a re-encode: at the default 82% the difference is hard to see but it is not bit-identical. JPEG also has no alpha channel, so a transparent WebP comes out on a white background.",
          "Animated WebP is flattened to its first frame — this converter works on still images. The output may also be larger than the WebP, since JPEG compresses less efficiently.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "In your browser — no upload" },
      { label: "Output", value: ".jpg (image/jpeg)" },
      { label: "Quality", value: "Lossy, slider from 10% to 100%" },
      { label: "Limit", value: "200 MB per file" },
    ],
    steps: [
      { title: "Drop the WebP", body: "Several files at once is fine." },
      { title: "Set the quality", body: "Raise it above 82% if the image contains fine text." },
      { title: "Download", body: "Save the .jpg and open it anywhere." },
    ],
    faqs: [
      {
        q: "What happens to transparency?",
        a: "It is filled with white, because JPEG cannot store an alpha channel. Convert to PNG instead if you need to keep it.",
      },
      {
        q: "Does converting lose quality?",
        a: "Slightly, since JPEG re-encodes the picture. At 82% or higher the loss is usually invisible; the file will not gain detail it never had.",
      },
      {
        q: "Is animation preserved?",
        a: "No. An animated WebP converts as its first frame only.",
      },
    ],
    related: ["jpg-to-webp", "png-to-jpg", "jpg-to-png"],
  },
  {
    slug: "svg-to-png",
    from: "SVG",
    to: "PNG",
    fromExt: "svg",
    target: "png",
    category: "image",
    title: "SVG to PNG Converter — Free Rasteriser",
    description:
      "Convert SVG to PNG in your browser at the size the file declares, transparency intact. Icons and logos become images any app can open.",
    lede: "An SVG is a set of instructions; a PNG is pixels. Turning one into the other is a rasterise step, and your browser already has the renderer — this tab draws the vector and reads the pixels back.",
    intro: [
      "The SVG is rendered by the browser's own engine and captured on a canvas, then written as a PNG. No vector tracer is involved and nothing is uploaded.",
    ],
    sections: [
      {
        heading: "What you get",
        body: [
          "A PNG at the width and height the SVG declares, capped at 8192 pixels on the long edge. Files that declare no size fall back to a square that fits the artwork.",
          "Transparency survives, so an icon with no background stays clean and can sit on any colour. That is the main reason to prefer PNG over JPG for logos and interface graphics.",
        ],
      },
      {
        heading: "Two things to watch for",
        body: [
          "Text inside an SVG is drawn with a font. If that font is not embedded in the file, the browser substitutes its own and the letterforms change — convert text to paths in your editor before exporting if the shape matters.",
          "External images, web fonts and stylesheets referenced by URL do not load during rasterisation, by design. An SVG that pulls in a remote logo will render with a gap. Inline everything into the file first.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "In your browser — no upload" },
      { label: "Output", value: ".png (image/png)" },
      { label: "Resolution", value: "The SVG's own size, up to 8192 px" },
      { label: "Limit", value: "200 MB per file" },
    ],
    steps: [
      { title: "Drop the SVG", body: "One icon or a whole set of them." },
      { title: "Choose PNG", body: "Already selected here; JPG, WebP and BMP are available too." },
      { title: "Download", body: "Save the .png. The vector original is untouched." },
    ],
    faqs: [
      {
        q: "Can I choose the output resolution?",
        a: "The PNG is rendered at the size the SVG declares, up to 8192 pixels on the long edge. To get a larger image, change the width and height in the SVG first.",
      },
      {
        q: "Why did the text in my SVG change?",
        a: "The font was not embedded, so the browser used its own. Convert the text to outlines in your design tool and export again.",
      },
      {
        q: "Is the PNG still editable as vector?",
        a: "No. Once rasterised it is pixels at a fixed size. Keep the SVG as the master and produce PNGs from it when you need one.",
      },
    ],
    related: ["png-to-jpg", "jpg-to-png", "png-to-webp"],
  },
  {
    slug: "pdf-to-word",
    from: "PDF",
    to: "Word",
    fromExt: "pdf",
    target: "docx",
    category: "document",
    title: "PDF to Word Converter — Free DOCX Export",
    description:
      "Convert a PDF into an editable Word document (.docx) with LibreOffice. Text, headings, lists and tables are rebuilt; scanned pages are not OCR'd.",
    lede: "A PDF is a printout; a Word file is a document. This conversion imports each page and rebuilds its text as editable paragraphs in a .docx that Word, Pages and Google Docs all open.",
    intro: [
      "LibreOffice opens the PDF, page by page, and exports the result as Office Open XML. The file is converted on the server, then deleted after your download or within 15 minutes.",
      "That makes this a real Word document — you can edit the text, restyle it, and reflow it to a different page size — rather than a PDF with a Word icon.",
    ],
    sections: [
      {
        heading: "What converts well",
        body: [
          "Born-digital PDFs come across best: documents exported from Word, Google Docs, InDesign or LaTeX. Paragraphs become paragraphs, headings keep their hierarchy, and bulleted or numbered lists stay lists. Simple tables survive as tables.",
          "The output keeps the text, not the page geometry. That is the point: you get a document you can edit, not a picture of one.",
        ],
      },
      {
        heading: "What will not be perfect",
        body: [
          "This is a re-interpretation. Multi-column layouts, floating text boxes, drop caps and unusual fonts can shift position, and a font the server does not have is substituted, which changes line breaks. Compare the first pages before you rely on it.",
          "A scanned PDF is a photograph of text. Unless the scan already has a hidden text layer, there is nothing to extract — this tool does not run OCR. If the text is selectable in a PDF reader, it will come across.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — LibreOffice" },
      { label: "Output", value: ".docx (Word 2007+)" },
      { label: "Layout", value: "Text rebuilt; geometry re-interpreted" },
      { label: "Limit", value: "100 MB per file" },
    ],
    steps: [
      { title: "Drop the PDF", body: "One file per run keeps the comparison simple." },
      { title: "Choose DOCX", body: "Already selected on this page." },
      { title: "Download and check", body: "Open it in Word or Google Docs; edit anything that shifted." },
    ],
    faqs: [
      {
        q: "Is the output a real .docx file?",
        a: "Yes — Office Open XML, the format Word 2007 and later use. Google Docs, Pages, LibreOffice and Word all open it.",
      },
      {
        q: "Can it read a scanned PDF?",
        a: "Only if the scan already contains a hidden text layer. There is no OCR on this server, so a pure image scan comes back empty rather than guessed at.",
      },
      {
        q: "How long is the file kept?",
        a: "The working copy is deleted after your download or within 15 minutes, whichever comes first. Nothing is archived.",
      },
    ],
    related: ["word-to-pdf", "pdf-to-jpg"],
  },
  {
    slug: "word-to-pdf",
    from: "Word",
    to: "PDF",
    fromExt: "docx",
    target: "pdf",
    category: "document",
    title: "Word to PDF Converter — DOCX, DOC & ODT",
    description:
      "Convert Word documents to PDF with LibreOffice: DOCX, DOC, ODT and RTF keep their layout, images, hyperlinks and page breaks. Free, no account.",
    lede: "PDF is what you send when the layout must not move. LibreOffice lays the document out on the server and writes a PDF with the same page size, margins and page breaks.",
    intro: [
      "Drop a .docx, .doc, .odt or .rtf; the server opens it in LibreOffice and exports a PDF. The result opens identically on a phone, a printer and a colleague's laptop, which is the whole reason to send one.",
    ],
    sections: [
      {
        heading: "What is preserved",
        body: [
          "Headings, tables, images, headers, footers, footnotes, hyperlinks and page breaks. The document's own page size and orientation are kept, so an A4 letter stays A4 and a landscape deck stays landscape.",
          "Text stays selectable and searchable in the PDF — this is a real export, not a picture of the pages.",
        ],
      },
      {
        heading: "What can shift",
        body: [
          "Fonts. A typeface that is not installed on the server is replaced with the closest match, and that changes line breaks and possibly page breaks. The service ships a broad font set, but a corporate brand font may not be in it.",
          "Tracked changes and comments are a review layer, not document content; finalise them in Word before converting if the PDF must show the accepted text.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — LibreOffice" },
      { label: "Output", value: ".pdf" },
      { label: "Inputs", value: "DOCX, DOC, ODT, RTF" },
      { label: "Limit", value: "100 MB per file" },
    ],
    steps: [
      { title: "Drop the Word file", body: "DOCX, DOC, ODT and RTF are all accepted." },
      { title: "Choose PDF", body: "Already selected on this page." },
      { title: "Download", body: "Check page one and the last page for shifted breaks." },
    ],
    faqs: [
      {
        q: "Which Word formats can I convert?",
        a: "DOCX and the older DOC, plus ODT from LibreOffice and RTF. PowerPoint and Excel files are handled by their own tools and produce their own PDFs.",
      },
      {
        q: "Do hyperlinks and images survive?",
        a: "Yes. Images are embedded in the PDF and links stay clickable, provided they were links in the source document.",
      },
      {
        q: "Is there a page limit?",
        a: "No page count limit, only the 100 MB file limit. Very large documents simply take longer.",
      },
    ],
    related: ["pdf-to-word", "pdf-to-jpg"],
  },
  {
    slug: "pdf-to-jpg",
    from: "PDF",
    to: "JPG",
    fromExt: "pdf",
    target: "pdf-to-jpg",
    category: "pdf",
    title: "PDF to JPG Converter — Page Images, Free",
    description:
      "Render PDF pages to JPG at 150 dpi. A single page gives one image; longer documents come back as a ZIP of numbered JPG pages.",
    lede: "Sometimes you need a picture of a page rather than the page itself — for a slide, a chat message, or a form that only accepts images. Every page is rendered at 150 dpi.",
    intro: [
      "Pages are rasterised by the PDF engine built into the service, not by a screenshot of a viewer, so the output is the page itself at a fixed resolution.",
    ],
    sections: [
      {
        heading: "How the output is packed",
        body: [
          "A one-page PDF gives you a single .jpg. Anything longer comes back as a ZIP whose name says which image format it holds — page-01.jpg, page-02.jpg and so on — because one file per page would otherwise mean a pile of downloads.",
          "A job renders up to 100 pages at a time. Split a longer document first, or export the range you need.",
        ],
      },
      {
        heading: "What you give up",
        body: [
          "Text stops being selectable and searchable, and 150 dpi is screen resolution: fine for slides, chat and previews, not for print. Small type may show JPEG ringing around the letters.",
          "If you need crisper page images, PDF to PNG uses the same renderer without lossy compression, which keeps text edges clean at the cost of a larger file.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — built-in PDF engine" },
      { label: "Output", value: ".jpg, or a ZIP of JPG pages" },
      { label: "Resolution", value: "150 dpi" },
      { label: "Limit", value: "100 pages, 100 MB" },
    ],
    steps: [
      { title: "Drop the PDF", body: "The page count is read before anything is rendered." },
      { title: "Choose PDF to JPG", body: "Already selected on this page." },
      { title: "Download", body: "One .jpg, or a ZIP of numbered pages for a longer document." },
    ],
    faqs: [
      {
        q: "Why did I get a ZIP instead of images?",
        a: "The PDF had more than one page. Multi-page jobs are bundled so you get every page in one download, numbered in reading order.",
      },
      {
        q: "Can I choose the DPI?",
        a: "Not on this page — pages render at 150 dpi. That is comparable to a good screen and keeps multi-page jobs quick.",
      },
      {
        q: "Does this need FFmpeg?",
        a: "No. PDF rendering and page export use the engine bundled with the service, so they work even when the media encoders are unavailable.",
      },
    ],
    related: ["pdf-to-word", "word-to-pdf", "png-to-jpg"],
  },
  {
    slug: "mp4-to-webm",
    from: "MP4",
    to: "WebM",
    fromExt: "mp4",
    target: "webm",
    category: "video",
    title: "MP4 to WebM Converter — VP9 Video, Free",
    description:
      "Convert MP4 to WebM with VP9 video and Opus audio on the server. Smaller files for the web that play in Chrome, Edge and Firefox.",
    lede: "WebM is the open container browsers prefer for video on the web. This encodes the picture as VP9 and the sound as Opus, which usually lands well under the MP4's size at similar quality.",
    intro: [
      "The file is uploaded to the conversion service, re-encoded by FFmpeg, and deleted after your download or within 15 minutes. Nothing is stored.",
    ],
    sections: [
      {
        heading: "What the encoder does",
        body: [
          "VP9 video at CRF 34 with a 96 kbps Opus audio track. Both are lossy, so this is a re-encode rather than a container swap — converting back and forth repeatedly will soften the picture each time.",
          "Resolution and frame rate are left alone; only the codec changes. That keeps the output predictable and the job as fast as it can be.",
        ],
      },
      {
        heading: "Time and compatibility",
        body: [
          "VP9 is a slow encoder. A few minutes of video can take a while on a shared server, so keep the tab open until the download appears — the job row counts the seconds for you.",
          "WebM plays in Chrome, Edge and Firefox, and in Safari 14.1 and later on macOS. Older iOS versions and most video editors will not open it; that is what the WebM to MP4 page is for.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — FFmpeg" },
      { label: "Output", value: ".webm (VP9 + Opus)" },
      { label: "Quality", value: "Lossy re-encode, CRF 34" },
      { label: "Limit", value: "100 MB per file" },
    ],
    steps: [
      { title: "Drop the MP4", body: "One file at a time keeps the encode predictable." },
      { title: "Choose WebM", body: "Already selected on this page." },
      { title: "Wait, then download", body: "The job timer runs while FFmpeg encodes; keep the tab open." },
    ],
    faqs: [
      {
        q: "Does it keep the resolution?",
        a: "Yes. Frames are re-encoded at their original size and frame rate; only the codec and bitrate strategy change.",
      },
      {
        q: "Will the WebM always be smaller?",
        a: "Usually, because VP9 compresses better than H.264. Very short clips, or ones already encoded at a low bitrate, may not shrink.",
      },
      {
        q: "Can I convert it back to MP4?",
        a: "Yes — the WebM to MP4 page does exactly that, re-encoding to H.264 for maximum compatibility.",
      },
    ],
    related: ["webm-to-mp4", "mp4-to-mp3"],
  },
  {
    slug: "webm-to-mp4",
    from: "WebM",
    to: "MP4",
    fromExt: "webm",
    target: "mp4",
    category: "video",
    title: "WebM to MP4 Converter — Plays Everywhere",
    description:
      "Convert WebM to MP4 with H.264 and AAC on the server, so the video opens in QuickTime, PowerPoint, phones and every video editor.",
    lede: "WebM is great on a web page and awkward everywhere else. H.264 in an MP4 container is the format every phone, television, editor and slide deck will open without complaint.",
    intro: [
      "FFmpeg re-encodes the video to H.264 and the audio to AAC, then the finished file is served straight back to your browser and deleted from the server.",
    ],
    sections: [
      {
        heading: "What the encoder does",
        body: [
          "H.264 at CRF 23 with yuv420p chroma, which is what hardware decoders and older software expect. Audio becomes AAC at 128 kbps, and the file carries faststart so it begins playing before it has fully downloaded.",
        ],
      },
      {
        heading: "What changes",
        body: [
          "A lossy re-encode: the picture is visually very close but not identical, and detail in fast motion can shift slightly. H.264 is less efficient than VP9, so the MP4 may be larger than the WebM it came from.",
          "If size matters more than compatibility, run the result through Compress Videos and pick a lower quality setting rather than converting twice.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — FFmpeg" },
      { label: "Output", value: ".mp4 (H.264 + AAC)" },
      { label: "Quality", value: "Lossy re-encode, CRF 23" },
      { label: "Limit", value: "100 MB per file" },
    ],
    steps: [
      { title: "Drop the WebM", body: "Drag it onto the dock or click to browse." },
      { title: "Choose MP4", body: "Already selected on this page." },
      { title: "Download", body: "Open it in QuickTime or your editor to confirm." },
    ],
    faqs: [
      {
        q: "Will QuickTime open the result?",
        a: "Yes. H.264 video with AAC audio is native to macOS, iOS and Windows, and to every mainstream editor.",
      },
      {
        q: "Does the audio stay in sync?",
        a: "Yes. The audio is re-encoded from the same stream, so it keeps its place on the timeline.",
      },
      {
        q: "Why is the MP4 larger than the WebM?",
        a: "H.264 is less efficient than VP9 at the same visual quality. Compatibility is what you are buying here.",
      },
    ],
    related: ["mp4-to-webm", "mp4-to-mp3"],
  },
  {
    slug: "mp4-to-mp3",
    from: "MP4",
    to: "MP3",
    fromExt: "mp4",
    target: "mp3",
    category: "video",
    title: "MP4 to MP3 Converter — Extract the Audio",
    description:
      "Pull the soundtrack out of an MP4 as a 192 kbps MP3 and drop the video. Works for lectures, interviews, music videos and screen recordings.",
    lede: "A video file is a picture track and a sound track in one box. This throws the picture away and writes the sound as an MP3 that any player, phone or car stereo will take.",
    intro: [
      "FFmpeg reads the audio stream, re-encodes it to MP3 and discards the video frames entirely, so the job is much faster than a full video conversion.",
    ],
    sections: [
      {
        heading: "What the output is",
        body: [
          "MP3 at 192 kbps constant bitrate, with the original channel layout kept — stereo stays stereo, mono stays mono. Video frames are dropped, not compressed, so they cost no time.",
          "For a lecture, an interview or a music video, this is usually the smallest file that still sounds right.",
        ],
      },
      {
        heading: "When to use it",
        body: [
          "Recordings where only the talking matters, music from a video, or something destined for a podcast app or an older car stereo.",
          "If you want the audio exactly as it was, convert to FLAC or WAV from the Audio Converter instead — those keep the samples losslessly, at the cost of size.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — FFmpeg" },
      { label: "Output", value: ".mp3 at 192 kbps" },
      { label: "Video", value: "Discarded, not re-encoded" },
      { label: "Limit", value: "100 MB per file" },
    ],
    steps: [
      { title: "Drop the MP4", body: "Any video the service can decode works here." },
      { title: "Choose MP3 audio", body: "Already selected on this page." },
      { title: "Download", body: "Save the .mp3 and play it anywhere." },
    ],
    faqs: [
      {
        q: "Does the audio quality drop?",
        a: "Slightly — MP3 at 192 kbps is a lossy re-encode of whatever the video carried. For speech it is inaudible; for music, use FLAC or WAV if you need the original.",
      },
      {
        q: "Can I keep the audio untouched?",
        a: "Not with MP3. Convert the video to WAV or FLAC instead, which store the decoded samples losslessly.",
      },
      {
        q: "Is the video file stored afterwards?",
        a: "No. The upload is deleted after your download or within 15 minutes, whichever comes first.",
      },
    ],
    related: ["mp4-to-webm", "webm-to-mp4"],
  },
  {
    slug: "epub-to-mobi",
    from: "EPUB",
    to: "MOBI",
    fromExt: "epub",
    target: "mobi",
    category: "ebook",
    title: "EPUB to MOBI Converter — Send to Kindle",
    description:
      "Convert EPUB to MOBI with Calibre for older Kindles and reading apps that will not take EPUB. Chapters, cover and table of contents kept.",
    lede: "Amazon's older Kindles and a handful of reading apps want MOBI. Calibre re-wraps the book on the server, keeping chapter order, cover image and table of contents.",
    intro: [
      "Calibre reads the EPUB, rebuilds the book in the Mobipocket format and returns a .mobi your device can open. The upload is deleted afterwards.",
    ],
    sections: [
      {
        heading: "What the conversion keeps",
        body: [
          "The text, chapter structure, images and metadata — title, author, language and cover. The table of contents is rebuilt from the EPUB's navigation document, so a book with a proper nav file gets a working Kindle menu.",
          "Text reflows to the device's screen; this is a reflowable format, not a fixed page layout.",
        ],
      },
      {
        heading: "Before you convert",
        body: [
          "DRM is the wall. A book bought with Adobe DRM or an Amazon DRM layer cannot be converted here, and the job fails rather than producing a broken file. Convert only books you are entitled to move between devices.",
          "MOBI is legacy. A current Kindle accepts EPUB directly through Send to Kindle, and AZW3 is a better fit than MOBI for newer devices — the Ebook Converter offers both.",
        ],
      },
    ],
    facts: [
      { label: "Where it runs", value: "On the server — Calibre" },
      { label: "Output", value: ".mobi" },
      { label: "Input", value: "DRM-free EPUB" },
      { label: "Limit", value: "100 MB per file" },
    ],
    steps: [
      { title: "Drop the EPUB", body: "One book per run; the cover is read from the file." },
      { title: "Choose MOBI", body: "Already selected on this page." },
      { title: "Download and copy", body: "Transfer the .mobi to the device, or use Send to Kindle." },
    ],
    faqs: [
      {
        q: "Will my Kindle open the result?",
        a: "Older Kindles do. Newer devices prefer AZW3 or EPUB through Send to Kindle, both of which this converter also produces.",
      },
      {
        q: "Why did the conversion fail?",
        a: "Most often DRM, or an EPUB with a malformed spine. Calibre refuses a locked book rather than outputting something unreadable.",
      },
      {
        q: "Is the cover kept?",
        a: "Yes, when the EPUB declares one in its metadata.",
      },
    ],
    related: [],
  },
];

export const pairBySlug = (slug: string) => pairs.find((pair) => pair.slug === slug);

/** The pairs whose converter lives in one category, for the tool page sidebar. */
export const pairsForCategory = (category: string) =>
  pairs.filter((pair) => pair.category === category);
