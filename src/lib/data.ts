import type { Kind } from "./convert";

export type CategoryIcon =
  | "image"
  | "audio"
  | "video"
  | "document"
  | "archive"
  | "ebook"
  | "device"
  | "web"
  | "pdf"
  | "bmp"
  | "compress";

export type Target = {
  ext: string;
  label: string;
  mime: string;
  /** true when the conversion runs entirely in the browser */
  client: boolean;
  hint?: string;
  /** dispatch name when two tools share an output extension, as merge and images-to-PDF do */
  op?: string;
};

/** The name a target is chosen, linked and dispatched by. */
export const targetKey = (target: Target) => target.op ?? target.ext;

export type FamilyId = "image" | "video" | "audio" | "text" | "files" | "presets";

export type Category = {
  slug: string;
  family: FamilyId;
  name: string;
  icon: CategoryIcon;
  accent: string;
  blurb: string;
  detail: string;
  accept: string;
  kinds: Kind[];
  targets: Target[];
  quality?: boolean;
};

export const SITE = {
  tagline: "Free all-in-one file converter",
  email: "hello@freefileconvert.online",
  year: 2026,
};

const t = (
  ext: string,
  label: string,
  mime: string,
  client = false,
  hint?: string,
  op?: string,
): Target => ({ ext, label, mime, client, hint, op });

export const categories: Category[] = [
  {
    slug: "image",
    family: "image",
    name: "Image Converter",
    icon: "image",
    accent: "#1f3bff",
    blurb:
      "Turn any picture into PNG, JPG, WebP, BMP, GIF or a site favicon — with transparency, colour and size under control.",
    detail:
      "Drop a picture and choose what it becomes. PNG, JPG, WebP, BMP and ICO are written in this browser tab by drawing the image into a canvas, so the file never leaves your machine. GIF, TIFF, TGA and WBMP are encoded by FFmpeg on the conversion server.",
    accept: "image/*",
    kinds: ["image"],
    quality: true,
    targets: [
      t("png", "PNG", "image/png", true, "Lossless, keeps transparency"),
      t("jpg", "JPG", "image/jpeg", true, "Smallest for photographs"),
      t("webp", "WebP", "image/webp", true, "Modern, around 30% smaller"),
      t("bmp", "BMP", "image/bmp", true, "Uncompressed bitmap"),
      t("ico", "ICO", "image/x-icon", true, "Favicon, up to 256px"),
      t("gif", "GIF", "image/gif", false),
      t("tiff", "TIFF", "image/tiff", false),
      t("svg", "SVG", "image/svg+xml", false),
      t("tga", "TGA", "image/x-tga", false),
      t("eps", "EPS", "application/postscript", false),
      t("wbmp", "WBMP", "image/vnd.wap.wbmp", false),
    ],
  },
  {
    slug: "audio",
    family: "audio",
    name: "Audio Converter",
    icon: "audio",
    accent: "#0f9d8a",
    blurb:
      "MP3, AAC, FLAC, OGG, Opus, M4A and AIFF from any track FFmpeg can read — or a lossless WAV in this tab.",
    detail:
      "Compressed audio is re-encoded by FFmpeg on the conversion server: 192 kbps for MP3, AAC, M4A and WMA, quality-based Vorbis for OGG, 128 kbps Opus, and lossless FLAC or AIFF. WAV is different — this tab decodes the track and writes 16-bit PCM itself, so that file never leaves your machine.",
    accept: "audio/*",
    kinds: ["audio"],
    targets: [
      t("mp3", "MP3", "audio/mpeg", false, "192 kbps, plays everywhere"),
      t("aac", "AAC", "audio/aac", false, "192 kbps, raw ADTS stream"),
      t("flac", "FLAC", "audio/flac", false, "Lossless, roughly half the size of WAV"),
      t("ogg", "OGG", "audio/ogg", false, "Vorbis at quality 5"),
      t("opus", "OPUS", "audio/opus", false, "128 kbps, strongest at low bitrates"),
      t("m4a", "M4A", "audio/mp4", false, "AAC in an MP4 container"),
      t("aiff", "AIFF", "audio/aiff", false, "Uncompressed PCM in Apple's container"),
      t("wav", "WAV", "audio/wav", true, "16-bit PCM, written in this tab"),
      t("wma", "WMA", "audio/x-ms-wma", false, "192 kbps, Windows Media Audio"),
    ],
  },
  {
    slug: "video",
    family: "video",
    name: "Video Converter",
    icon: "video",
    accent: "#b45309",
    blurb:
      "MP4, WebM, MOV, MKV, AVI and more, with a resolution and bitrate you actually choose instead of a guess.",
    detail:
      "Video is re-encoded frame by frame on the conversion server, which ships FFmpeg. The file is uploaded, converted and deleted again; the encoder runs at the quality the target needs. Choose MP3 to drop the picture and keep the soundtrack.",
    accept: "video/*",
    kinds: ["video"],
    targets: [
      t("mp4", "MP4", "video/mp4"),
      t("webm", "WEBM", "video/webm"),
      t("mov", "MOV", "video/quicktime"),
      t("mkv", "MKV", "video/x-matroska"),
      t("avi", "AVI", "video/x-msvideo"),
      t("wmv", "WMV", "video/x-ms-wmv"),
      t("flv", "FLV", "video/x-flv"),
      t("mpg", "MPG", "video/mpeg"),
      t("ogv", "OGV", "video/ogg"),
      t("3gp", "3GP", "video/3gpp"),
      t("3g2", "3G2", "video/3gpp2"),
      t("mp3", "MP3 audio", "audio/mpeg", false, "Soundtrack only, 192 kbps"),
    ],
  },
  {
    slug: "document",
    family: "text",
    name: "Document Converter",
    icon: "document",
    accent: "#7c3aed",
    blurb:
      "Word to PDF, PDF to text and slides to text — the content is carried across exactly, and the original layout is kept by LibreOffice on the server.",
    detail:
      "Text, headings, slide notes and PDF pages are extracted on the conversion server and rebuilt as TXT, HTML or PDF. Layout-preserving DOCX, PPTX and XLSX output is produced by LibreOffice on that server, and the site says so if it is missing.",
    accept: ".doc,.docx,.odt,.rtf,.txt,.html,.pdf",
    kinds: ["document", "pdf"],
    targets: [
      t("pdf", "PDF", "application/pdf"),
      t("docx", "DOCX", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
      t("doc", "DOC", "application/msword"),
      t("odt", "ODT", "application/vnd.oasis.opendocument.text"),
      t("rtf", "RTF", "application/rtf"),
      t("txt", "TXT", "text/plain"),
      t("html", "HTML", "text/html"),
      t("pptx", "PPTX", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
      t("ppt", "PPT", "application/vnd.ms-powerpoint"),
      t("xlsx", "XLSX", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
    ],
  },
  {
    slug: "archive",
    family: "files",
    name: "Archive Converter",
    icon: "archive",
    accent: "#0369a1",
    blurb:
      "Repack an archive as ZIP, TAR, TAR.GZ, 7Z or TAR.BZ2 — the contents come across untouched.",
    detail:
      "Archives are unpacked and rebuilt on the conversion server, with 7-Zip handling 7Z, RAR and TAR.BZ2. Filenames and the folder tree are preserved, entries are never extracted as links, and an archive that unpacks to more than 512 MB is refused.",
    accept: ".zip,.rar,.7z,.tar,.gz,.bz2,.tgz",
    kinds: ["archive"],
    targets: [
      t("zip", "ZIP", "application/zip"),
      t("7z", "7Z", "application/x-7z-compressed"),
      t("tar.gz", "TAR.GZ", "application/gzip"),
      t("tar.bz2", "TAR.BZ2", "application/x-bzip2"),
    ],
  },
  {
    slug: "ebook",
    family: "text",
    name: "Ebook Converter",
    icon: "ebook",
    accent: "#be123c",
    blurb:
      "EPUB, FB2 or PDF to EPUB, TXT, HTML, PDF or a Kindle format — chapters are rebuilt in reading order.",
    detail:
      "EPUB, FB2 and PDF are parsed on the conversion server and rebuilt as EPUB, PDF, TXT or HTML. Kindle and Palm formats — MOBI, AZW3, LIT, LRF, PDB and TCR — are read and written by Calibre on that server.",
    accept: ".epub,.mobi,.azw3,.fb2,.lit,.lrf,.pdb,.tcr,.pdf",
    kinds: ["ebook", "document", "pdf"],
    targets: [
      t("epub", "EPUB", "application/epub+zip"),
      t("mobi", "MOBI", "application/x-mobipocket-ebook"),
      t("azw3", "AZW3", "application/vnd.amazon.ebook"),
      t("pdf", "PDF", "application/pdf"),
      t("fb2", "FB2", "application/x-fictionbook+xml"),
      t("lit", "LIT", "application/x-ms-reader"),
      t("lrf", "LRF", "application/x-sony-bbeb"),
      t("pdb", "PDB", "application/x-palm-database"),
      t("tcr", "TCR", "application/x-tcr"),
    ],
  },
  {
    slug: "device",
    family: "presets",
    name: "Device Converter",
    icon: "device",
    accent: "#475569",
    blurb:
      "Prepare one file for a phone, tablet or console — the right container, codec and resolution for each.",
    detail:
      "Every device preset re-encodes video to an MP4 capped at 720p, the container these players all accept. The work runs through FFmpeg on the conversion server.",
    accept: "image/*,audio/*,video/*",
    kinds: ["image", "audio", "video"],
    targets: [
      t("iphone", "iPhone", "video/mp4"),
      t("ipad", "iPad", "video/mp4"),
      t("ipod", "iPod", "video/mp4"),
      t("android", "Android", "video/mp4"),
      t("blackberry", "BlackBerry", "video/3gpp"),
      t("playstation", "PlayStation", "video/mp4"),
      t("psp", "PSP", "video/mp4"),
      t("xbox", "XBOX", "video/mp4"),
      t("wii", "Wii", "video/mp4"),
    ],
  },
  {
    slug: "webservice",
    family: "presets",
    name: "Webservice Converter",
    icon: "web",
    accent: "#0d9488",
    blurb:
      "Fit a file inside the limits of WhatsApp, Twitter, Instagram, Telegram and the rest before you upload it.",
    detail:
      "Every service accepts a 720p MP4 with a lighter audio track, which is what these presets produce. Per-service size caps are not enforced.",
    accept: "image/*,audio/*,video/*",
    kinds: ["image", "audio", "video"],
    targets: [
      t("whatsapp", "WhatsApp", "video/mp4"),
      t("instagram", "Instagram", "video/mp4"),
      t("twitter", "Twitter / X", "video/mp4"),
      t("facebook", "Facebook", "video/mp4"),
      t("youtube", "YouTube", "video/mp4"),
      t("telegram", "Telegram", "video/mp4"),
      t("viber", "Viber", "video/mp4"),
      t("vimeo", "Vimeo", "video/mp4"),
      t("twitch", "Twitch", "video/mp4"),
      t("dailymotion", "Dailymotion", "video/mp4"),
    ],
  },
  {
    slug: "pdf",
    family: "text",
    name: "PDF Converter",
    icon: "pdf",
    accent: "#dc2626",
    blurb:
      "Merge several PDFs into one, split a document into a PDF per page, flatten pages into JPG or PNG, or bind pictures into a single PDF.",
    detail:
      "Pages are read and written by a built-in PDF engine, so merging, splitting and page export need no external tool. Merge appends each file's own pages in the order shown; split returns a ZIP with one single-page PDF per page. PDF to JPG and PDF to PNG render every page at 150 dpi: one image for a single page, or a ZIP of page images for a longer PDF, which is named for its image format. Pictures can be bound into a single PDF.",
    accept: "application/pdf,image/*",
    kinds: ["pdf", "image"],
    targets: [
      t("pdf", "Merge PDFs", "application/pdf", false, "Appends the files in the order shown", "merge-pdf"),
      t("zip", "Split PDF", "application/zip", false, "One single-page PDF per page, in a ZIP", "split-pdf"),
      t("pdf-to-jpg", "PDF to JPG", "image/jpeg", false, "One image, or a ZIP of JPG pages"),
      t("pdf-to-png", "PDF to PNG", "image/png", false, "One image, or a ZIP of PNG pages"),
      t("pdf", "Images to PDF", "application/pdf", false, "One page per picture", "images-to-pdf"),
    ],
  },
  {
    slug: "bmp",
    family: "image",
    name: "BMP Converter",
    icon: "bmp",
    accent: "#64748b",
    blurb:
      "Old bitmaps are large and rarely open cleanly. Bring them into PNG, JPG or WebP without touching the pixels.",
    detail:
      "BMP is not compressed, so the same picture is often ten times smaller as PNG. PNG, JPG and WebP are rewritten in this tab — no upload, no queue; GIF and TIFF are encoded by FFmpeg on the server.",
    accept: ".bmp,image/bmp",
    kinds: ["image"],
    targets: [
      t("png", "PNG", "image/png", true, "Lossless, lossless size drop"),
      t("jpg", "JPG", "image/jpeg", true),
      t("webp", "WebP", "image/webp", true),
      t("gif", "GIF", "image/gif"),
      t("tiff", "TIFF", "image/tiff"),
    ],
  },
  {
    slug: "compress-image",
    family: "image",
    name: "Compress Images",
    icon: "compress",
    accent: "#ca8a04",
    blurb:
      "Shrink a photograph or graphic until it fits, watching the size fall as the quality slider moves.",
    detail:
      "Re-encoding as JPG or WebP with a chosen quality is the honest way to lose bytes. You see the before and after size before you download, and the original is never modified.",
    accept: "image/*",
    kinds: ["image"],
    quality: true,
    targets: [
      t("jpg", "Compressed JPG", "image/jpeg", true),
      t("webp", "Compressed WebP", "image/webp", true),
      t("png", "Compressed PNG", "image/png", true),
      t("svg", "Minified SVG", "image/svg+xml", true, "Strips comments and dead space"),
    ],
  },
  {
    slug: "compress-pdf",
    family: "text",
    name: "Compress Documents",
    icon: "pdf",
    accent: "#b91c1c",
    blurb:
      "A 40MB scan does not have to stay 40MB. Pages are re-rendered at a lower resolution, which flattens text into an image.",
    detail:
      "Every page is re-rendered at 110 dpi and re-embedded as a JPEG, which shrinks scans substantially and text-heavy files barely at all. Text stops being selectable, and if the flattened copy is not smaller the original is returned untouched and says why.",
    accept: "application/pdf",
    kinds: ["pdf"],
    targets: [t("pdf", "Compress PDF", "application/pdf")],
  },
  {
    slug: "compress-video",
    family: "video",
    name: "Compress Videos",
    icon: "compress",
    accent: "#0f766e",
    blurb:
      "Cut a video down for email or a chat window with a quality slider that maps onto the encoder's CRF.",
    detail:
      "Re-encoding at a lower CRF is the reliable way to lose bytes, and the quality slider maps straight onto it. The work runs through FFmpeg on the conversion server.",
    accept: "video/*",
    kinds: ["video"],
    targets: [t("mp4", "Compress MP4", "video/mp4"), t("webm", "Compress WebM", "video/webm")],
  },
];

export type Family = {
  id: FamilyId;
  name: string;
  icon: CategoryIcon;
  blurb: string;
};

/** The section every converter is filed under, most-used first. */
export const families: Family[] = [
  {
    id: "image",
    name: "Image",
    icon: "image",
    blurb: "Pictures, favicons and compression — PNG, JPG, WebP, BMP and ICO all convert in the tab.",
  },
  {
    id: "video",
    name: "Video",
    icon: "video",
    blurb: "Every video container, plus the tool that makes one small enough to send.",
  },
  {
    id: "audio",
    name: "Audio",
    icon: "audio",
    blurb: "WAV in the tab; MP3, AAC, FLAC, OGG, Opus, M4A and AIFF through FFmpeg on the server.",
  },
  {
    id: "text",
    name: "Text & documents",
    icon: "document",
    blurb: "Word files, slides, ebooks and PDFs — anything whose content is text on a page.",
  },
  {
    id: "files",
    name: "Archives",
    icon: "archive",
    blurb: "Whole folders repacked from one archive container to another.",
  },
  {
    id: "presets",
    name: "Devices & services",
    icon: "device",
    blurb: "The same file, fitted to a phone, a console or a social platform's limits.",
  },
];

export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);

export const familyById = (id: FamilyId) => families.find((f) => f.id === id) ?? families[0];

export const categoriesByFamily = (id: FamilyId) => categories.filter((c) => c.family === id);


export const steps = [
  {
    title: "Drop the file",
    body: "Drag it onto the dock, paste from the clipboard or browse. Several files at once is fine.",
  },
  {
    title: "Pick the target",
    body: "Choose a format from the list. Anything marked browser-side converts here; the rest is converted on the server.",
  },
  {
    title: "Save the result",
    body: "Each finished file appears with its old and new size. Download one, or all of them.",
  },
];

export const faqs = [
  {
    q: "Is it really free?",
    a: "Yes. No account, no trial, no card, and no daily quota on browser-side conversions. Server jobs are rate limited per IP so one script cannot occupy the encoder.",
  },
  {
    q: "Where do my files go?",
    a: "For formats marked “browser”, nowhere: the conversion happens in memory in your tab and the file never touches a network. Server-side formats are uploaded to the conversion service, converted, and the working copy is deleted after the download or within 15 minutes — whichever comes first.",
  },
  {
    q: "Which conversions work offline?",
    a: "PNG, JPG, WebP, BMP and ICO for images; WAV for audio; image compression and SVG minification. Those run without any server at all.",
  },
  {
    q: "Why do some formats need a server?",
    a: "Video, compressed audio (MP3, AAC, FLAC, OGG, Opus, M4A, AIFF) and GIF/TIFF/TGA/WBMP pictures need FFmpeg; layout-exact office output needs LibreOffice; Kindle and Palm ebooks (MOBI, AZW3, LIT, LRF, PDB, TCR) need Calibre; 7Z, RAR and TAR.BZ2 archives need 7-Zip. The service ships all four, marks any target this install cannot run on the converter pages, and names the missing engine instead of returning a file that is not what it claims.",
  },
  {
    q: "Is there a file size limit?",
    a: "200MB per file for browser-side work, which is roughly what a tab can hold without falling over, and 100MB for server-side jobs.",
  },
  {
    q: "Does converting lose quality?",
    a: "The first lossless pair (BMP to PNG) does not. Anything moving to JPG or WebP is lossy, which is why the quality slider is in your hands rather than fixed at a default.",
  },
  {
    q: "Can I convert several files at once?",
    a: "Yes. Add as many as you like; they run one after another and each row keeps its own download link.",
  },
  {
    q: "Do you keep a copy of anything I upload?",
    a: "No. Server jobs write one temporary file in the system temp folder and delete it after the download or within 15 minutes, whichever comes first. Nothing is archived.",
  },
];

export const stats = [
  { value: "13", label: "converters" },
  { value: "70+", label: "target formats" },
  { value: "0", label: "accounts needed" },
  { value: "200MB", label: "per file, in-tab" },
];
