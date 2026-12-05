import {
  categories,
  categoryBySlug,
  faqs,
  families,
  familyById,
  steps,
  type Category,
  type FamilyId,
} from "./data";
import { pairBySlug, pairs, type Pair } from "./pairs";

export const SITE_URL = "https://www.freefileconvert.online";
export const BRAND = "freefileconvert.online";

export type PageMeta = {
  path: string;
  title: string;
  description: string;
  robots?: string;
  jsonLd: Record<string, unknown>[];
};

const INDEXABLE = "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";
const NOINDEX = "noindex,follow";

/** An absolute URL for a site path; "/" keeps the single trailing slash. */
export const absUrl = (path: string) => `${SITE_URL}${path}`;

export const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Trim to roughly what a search result shows, ending on a word boundary. */
const clip = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 60 ? space : max).trimEnd()}…`;
};

const breadcrumb = (trail: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: absUrl(path),
  })),
});

const faqPage = (items: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
});

const itemList = (name: string, items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    url: absUrl(item.path),
  })),
});

const website = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: BRAND,
  url: absUrl("/"),
  inLanguage: "en",
  description:
    "Free online file converter for images, audio, video, documents, ebooks, archives and PDFs.",
});

const webApplication = () => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: BRAND,
  url: absUrl("/"),
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any (web browser)",
  browserRequirements: "Requires JavaScript",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description:
    "Convert images, audio, video, documents, ebooks, archives and PDFs, or compress a file. Common image and WAV conversions run in the browser without an upload.",
  featureList: [
    "Browser-side image conversion (PNG, JPG, WebP, BMP, ICO)",
    "Video, audio, document, archive and ebook conversion on the server",
    "PDF merge, split, page export and image compression",
  ],
});

const application = (category: Category, path: string) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: category.name,
  url: absUrl(path),
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any (web browser)",
  isAccessibleForFree: true,
  description: category.blurb,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: category.targets.map((target) => target.label),
});

const pairApplication = (pair: Pair, path: string) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: `${pair.from} to ${pair.to} Converter`,
  url: absUrl(path),
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any (web browser)",
  isAccessibleForFree: true,
  description: pair.description,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: pair.facts.map((fact) => `${fact.label}: ${fact.value}`),
});

const pairHowTo = (pair: Pair) => ({
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: `How to convert ${pair.from} to ${pair.to}`,
  totalTime: "PT1M",
  step: pair.steps.map((step, index) => ({
    "@type": "HowToStep",
    position: index + 1,
    name: step.title,
    text: step.body,
  })),
});

const howTo = (category: Category) => ({
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: `How to convert a file with the ${category.name.toLowerCase()}`,
  totalTime: "PT1M",
  step: steps.map((step, index) => ({
    "@type": "HowToStep",
    position: index + 1,
    name: step.title,
    text: step.body,
  })),
});

type FixedPage = { title: string; description: string };

const STATIC: Record<string, FixedPage> = {
  "/": {
    title: "Free File Converter — Images, Video, PDF & Ebooks",
    description:
      "Convert images, video, audio, PDFs, documents, ebooks and archives free — in your browser or on our server. No account, no install, no watermark.",
  },
  "/formats": {
    title: "All File Formats & Conversions — Free Converter",
    description:
      "Every input and target this converter supports in one table: 70+ file formats across images, audio, video, documents, ebooks, archives and PDF.",
  },
  "/faq": {
    title: "File Conversion FAQ — Privacy, Limits & Quality",
    description:
      "Where your files go, which conversions work offline, the 100 MB and 200 MB limits, quality loss and which engine handles each format.",
  },
  "/about": {
    title: "About freefileconvert.online — How It Works",
    description:
      "How this converter is built: images and WAV audio convert in your browser, heavier codecs run on its own server. No accounts, no stored files.",
  },
  "/privacy": {
    title: "Privacy Policy — Your Files Are Not Kept",
    description:
      "Where converted files go, how long server-side copies live, which technical logs our hosts keep, and what this site deliberately does not collect.",
  },
  "/terms": {
    title: "Terms of Service — Free File Converter",
    description:
      "What you may convert, the upload and rate limits, availability, who owns the output, and the limits of liability for this free service.",
  },
  "/cookies": {
    title: "Cookie Policy — This Site Sets No Cookies",
    description:
      "freefileconvert.online sets no cookies and stores nothing in your browser. What the font host and conversion service still see, and what ads would change.",
  },
  "/imprint": {
    title: "Imprint — Operator & Contact",
    description:
      "Who operates freefileconvert.online, how to reach them for legal notices and takedown requests, and where the site and conversion service are hosted.",
  },
};

const FAMILY_SEO: Record<FamilyId, FixedPage> = {
  image: {
    title: "Image Converters — PNG, JPG, WebP, BMP & ICO",
    description:
      "PNG, JPG, WebP, BMP, ICO, GIF and TIFF conversion plus image compression. The common formats run in your browser; nothing is uploaded.",
  },
  video: {
    title: "Video Converters — MP4, WebM, MOV, MKV & AVI",
    description:
      "Convert MP4, WebM, MOV, MKV, AVI and more, extract the soundtrack, or compress a video for email and chat — encoded by FFmpeg on the server.",
  },
  audio: {
    title: "Audio Converters — MP3, FLAC, WAV, AAC & OGG",
    description:
      "MP3, AAC, FLAC, OGG, Opus, M4A, AIFF and WMA from any track, or a lossless WAV written in your browser. No account, and no upload for WAV.",
  },
  text: {
    title: "Document & Ebook Converters — PDF, DOCX, EPUB",
    description:
      "Word, PDF, slides, EPUB and Kindle formats converted with the layout intact, plus a PDF compressor — run on the server by LibreOffice and Calibre.",
  },
  files: {
    title: "Archive Converters — ZIP, 7Z, TAR.GZ & TAR.BZ2",
    description:
      "Repack ZIP, 7Z, TAR.GZ and TAR.BZ2 archives, with RAR and 7Z input support. Folder names and the file tree come across untouched.",
  },
  presets: {
    title: "Device & Social Presets — iPhone, Android, YouTube",
    description:
      "One file, fitted to an iPhone, iPad, Android, PlayStation, Xbox, Wii or WhatsApp, Instagram, YouTube, Telegram and the rest.",
  },
};

/** A tool page's title lists the first targets, unless that gets too long for a result. */
const toolTitle = (category: Category) => {
  const targets = category.targets
    .slice(0, 3)
    .map((target) => target.label)
    .join(", ");
  const full = `${category.name} — ${targets}`;
  return full.length <= 62 ? full : category.name;
};

function staticJsonLd(path: string): Record<string, unknown>[] {
  if (path === "/") return [website(), webApplication()];
  if (path === "/faq") return [faqPage(faqs), breadcrumb([["Home", "/"], ["FAQ", "/faq"]])];
  if (path === "/formats") {
    return [
      itemList(
        "File formats",
        categories.map((category) => ({ name: category.name, path: `/convert/${category.slug}` })),
      ),
      breadcrumb([["Home", "/"], ["Formats", "/formats"]]),
    ];
  }
  const label: Record<string, string> = {
    "/about": "About",
    "/privacy": "Privacy Policy",
    "/terms": "Terms of Service",
    "/cookies": "Cookie Policy",
    "/imprint": "Imprint",
  };
  return [breadcrumb([["Home", "/"], [label[path] ?? path, path]])];
}

export function pageMeta(rawPath: string): PageMeta {
  const path = rawPath.replace(/\/+$/, "") || "/";

  const fixed = STATIC[path];
  if (fixed) {
    return { path, title: fixed.title, description: fixed.description, jsonLd: staticJsonLd(path) };
  }

  if (path.startsWith("/sections/")) {
    const family = families.find((item) => item.id === path.slice("/sections/".length));
    if (family) {
      const seo = FAMILY_SEO[family.id];
      const items = categories.filter((category) => category.family === family.id);
      return {
        path,
        title: seo.title,
        description: seo.description,
        jsonLd: [
          itemList(
            seo.title,
            items.map((category) => ({ name: category.name, path: `/convert/${category.slug}` })),
          ),
          breadcrumb([
            ["Home", "/"],
            ["Formats", "/formats"],
            [family.name, path],
          ]),
        ],
      };
    }
  }

  if (path.startsWith("/convert/")) {
    const category = categoryBySlug(path.slice("/convert/".length));
    if (category) {
      const family = familyById(category.family);
      return {
        path,
        title: toolTitle(category),
        description: clip(category.blurb, 155),
        jsonLd: [
          application(category, path),
          howTo(category),
          faqPage(faqs.slice(0, 3)),
          breadcrumb([
            ["Home", "/"],
            ["Formats", "/formats"],
            [family.name, `/sections/${family.id}`],
            [category.name, path],
          ]),
        ],
      };
    }
  }

  const pair = pairBySlug(path.slice(1));
  if (pair) {
    const category = categoryBySlug(pair.category);
    if (category) {
      const label = `${pair.from} to ${pair.to}`;
      return {
        path,
        title: pair.title,
        description: pair.description,
        jsonLd: [
          pairApplication(pair, path),
          pairHowTo(pair),
          faqPage(pair.faqs),
          breadcrumb([
            ["Home", "/"],
            ["Formats", "/formats"],
            [category.name, `/convert/${category.slug}`],
            [label, path],
          ]),
        ],
      };
    }
  }

  return {
    path,
    title: "Page not found — freefileconvert.online",
    description:
      "That page is not on freefileconvert.online. Browse every converter and supported format from the formats table instead.",
    robots: NOINDEX,
    jsonLd: [],
  };
}

/** Every indexable URL, in the order the sitemap and prerender use. */
export function allPaths(): string[] {
  return [
    ...Object.keys(STATIC),
    ...families.map((family) => `/sections/${family.id}`),
    ...categories.map((category) => `/convert/${category.slug}`),
    ...pairs.map((pair) => `/${pair.slug}`),
  ];
}

/** The head tags for a page, as HTML. Shared by the build step and the router. */
export function headTags(meta: PageMeta): string {
  const url = absUrl(meta.path);
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${meta.robots ?? INDEXABLE}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${BRAND}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:image" content="${SITE_URL}/icon-512.png" />`,
    `<meta property="og:image:width" content="512" />`,
    `<meta property="og:image:height" content="512" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/icon-512.png" />`,
  ];

  for (const item of meta.jsonLd) {
    // `<` is escaped so a value can never close the script element early.
    tags.push(
      `<script type="application/ld+json" data-seo>${JSON.stringify(item).replace(/</g, "\\u003c")}</script>`,
    );
  }

  return tags.map((tag) => `    ${tag}`).join("\n");
}
