import { headTags, pageMeta } from "./seo";

const MANAGED = [
  'meta[name="description"]',
  'meta[name="robots"]',
  'meta[property^="og:"]',
  'meta[name^="twitter:"]',
  'link[rel="canonical"]',
  "script[data-seo]",
].join(", ");

/**
 * Point the document at the current route. The page arrives prerendered with the
 * same tags; this keeps them right after a client-side navigation.
 */
export function applyMeta(path: string) {
  const meta = pageMeta(path);
  document.title = meta.title;

  document.head.querySelectorAll(MANAGED).forEach((node) => node.remove());

  const parsed = new DOMParser().parseFromString(`<head>${headTags(meta)}</head>`, "text/html");
  parsed.head.querySelectorAll("title").forEach((node) => node.remove());
  for (const node of Array.from(parsed.head.children)) {
    document.head.appendChild(document.importNode(node, true));
  }
}
