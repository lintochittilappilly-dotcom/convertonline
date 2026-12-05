import { SITE } from "../lib/data";
import { Link } from "../lib/router";

export type LegalKind = "privacy" | "terms" | "cookies" | "imprint";

type Doc = {
  title: string;
  lede: string;
  sections: { heading: string; paragraphs: string[] }[];
};

const UPDATED = "5 December 2026";

const LEGAL: Record<LegalKind, Doc> = {
  privacy: {
    title: "Privacy Policy",
    lede: "What is processed, where it goes, and how long it stays. The short version: files converted in your browser never leave your device.",
    sections: [
      {
        heading: "Where your files go",
        paragraphs: [
          "Conversions labelled “browser” happen in memory in your tab: the file is read from your disk, converted by your own browser, and offered back as a download. It is never transmitted anywhere. This covers PNG, JPG, WebP, BMP and ICO images, WAV audio, image compression and SVG minification.",
          "Targets that need a real codec are uploaded over HTTPS to a conversion service operated for this site, processed in a temporary directory, and returned as a download. The working copy is deleted once the download completes, or automatically after 15 minutes. Files are not archived, indexed, inspected for content, or shared with anyone.",
          "The site is served by Vercel and the conversion service runs on Railway. Both process requests on our behalf and keep standard technical logs — IP address, timestamp, URL, response status — for security and abuse prevention.",
        ],
      },
      {
        heading: "IP addresses and rate limiting",
        paragraphs: [
          "To stop one script from occupying the encoder, the conversion service counts requests per IP address in memory: 30 conversions and 120 downloads per minute, and one conversion at a time. Those counters live only in the running process and expire after a minute. They are never written to a database, joined to a file, or used for profiling or advertising.",
        ],
      },
      {
        heading: "What we do not collect",
        paragraphs: [
          "No accounts, no sign-up, no email capture, no conversion history, no analytics product and no advertising or tracking cookies. The site sets no cookies and uses no local storage, so nothing about you persists between visits.",
        ],
      },
      {
        heading: "Third parties",
        paragraphs: [
          "Web fonts are loaded from Google Fonts, which receives the IP address of every visitor that renders a page. There is no other third-party script on these pages: no analytics, no tag manager, no social embeds, no ad network.",
          "If advertising is added later, this policy and the cookie policy will be updated first, and visitors in the EEA and UK will be asked for consent before anything non-essential loads.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "Where the GDPR or UK GDPR applies, the processing described here rests on performing the service you asked for and on the legitimate interest of keeping it available and abuse-free.",
          "Because nothing is stored, there is usually nothing to export or erase. You can still ask what is held about you, object to processing, or complain to your data protection authority; requests go to the address below and are answered within 30 days.",
          "The service is not directed at children under 13, and no personal data is knowingly collected from them.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [`Questions about this policy: ${SITE.email}.`],
      },
    ],
  },

  terms: {
    title: "Terms of Service",
    lede: "The rules for using this converter: what you may convert, what the service promises, and where its limits are.",
    sections: [
      {
        heading: "The service",
        paragraphs: [
          "freefileconvert.online is a free file conversion service. No account is required and no payment is taken. Converting a file does not transfer any ownership of it.",
          "By using the site you accept these terms. If you do not accept them, please do not use the service.",
        ],
      },
      {
        heading: "What you may convert",
        paragraphs: [
          "Only files you own or are otherwise entitled to process. You are responsible for the content you upload and for how you use the result, including any copyright, privacy, confidentiality or contractual obligation that applies to it.",
          "You must not use the service for unlawful material, for malware, or for anything that infringes the rights of others. The service is a processing tool: it does not review, publish or distribute your files.",
        ],
      },
      {
        heading: "Fair use and limits",
        paragraphs: [
          "Do not overload, probe, scrape or circumvent the service, and do not automate it in a way that consumes capacity other visitors need. Requests are rate limited per IP address and simultaneous server-side conversions are capped; at the cap the service answers with a clear “busy” message rather than degrading for everyone.",
          "Server-side uploads are limited to 100 MB per file and in-browser conversions to 200 MB. Formats, size limits and available engines may change without notice.",
        ],
      },
      {
        heading: "Availability",
        paragraphs: [
          "The service is free and provided on a best-effort basis: no uptime guarantee, no support commitment, and no obligation to keep any particular conversion available. Maintenance, capacity or upstream outages may interrupt it, and it may be changed or discontinued.",
        ],
      },
      {
        heading: "Your files and the output",
        paragraphs: [
          "You keep all rights to the files you submit and to the files produced. You grant only the temporary permission needed to perform the conversion you requested — nothing more, and no licence to use, analyse or distribute your content.",
          "Server-side files are deleted after the download or within 15 minutes, whichever comes first. Keep your originals: no backup is made, and a failed or partial result is not recoverable.",
        ],
      },
      {
        heading: "No warranty or liability",
        paragraphs: [
          "The service is provided “as is” and “as available”, without warranties of any kind, including fitness for a particular purpose, accuracy of output or non-infringement. A conversion may change quality, metadata, layout or compatibility.",
          "To the extent permitted by law, the operator is not liable for indirect or consequential loss, lost data, lost profits or business interruption arising from use of the service. Where liability cannot be excluded, it is limited to the amount you paid, which is zero. Nothing here excludes liability for fraud, or any right you have under mandatory consumer law.",
        ],
      },
      {
        heading: "Trademarks",
        paragraphs: [
          "Format, device and service names are trademarks of their respective owners. They appear only to describe compatibility and imply no endorsement, partnership or affiliation.",
        ],
      },
      {
        heading: "Changes, law and contact",
        paragraphs: [
          "These terms were last updated on 5 December 2026 and may be revised as the service changes; the version published on this page applies from the moment it is posted. They are governed by the laws applicable at the operator's principal place of business, without regard to conflict-of-law rules.",
          `Questions: ${SITE.email}.`,
        ],
      },
    ],
  },

  cookies: {
    title: "Cookie Policy",
    lede: "This site sets no cookies. Here is what that means, and what would change if advertising is added.",
    sections: [
      {
        heading: "No cookies are set",
        paragraphs: [
          "The converter needs no session, no login and no preference cookie, so none is written, and the site uses no local storage or fingerprinting to recognise a returning visitor. Clearing cookies changes nothing about how it behaves, and blocking third-party cookies breaks no conversion.",
        ],
      },
      {
        heading: "What other domains still see",
        paragraphs: [
          "Web fonts are fetched from fonts.googleapis.com and fonts.gstatic.com, which tells Google your IP address and the page you are on, though it sets no cookie. The conversion service on railway.app receives the file you chose to upload plus ordinary connection data such as your IP address.",
        ],
      },
      {
        heading: "If advertising is added",
        paragraphs: [
          "Advertising is the likely way this service will pay for its encoders. If an ad network is integrated, this page will name each network, the cookies it sets and its retention period before the script goes live, and visitors in the EEA and UK will get a consent prompt with reject as prominent as accept. Nothing non-essential will load before that choice.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [`Questions about this policy: ${SITE.email}.`],
      },
    ],
  },

  imprint: {
    title: "Imprint",
    lede: "Who is responsible for this site.",
    sections: [
      {
        heading: "Operator",
        paragraphs: [
          "freefileconvert.online is an independent project run by its founder. It is not a company group and has no affiliated brands.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [
          `Email: ${SITE.email} — monitored, and the right route for legal notices, takedown requests and data protection questions. A postal address is available on request.`,
        ],
      },
      {
        heading: "Hosting and content",
        paragraphs: [
          "The site is served by Vercel and server-side conversions run on Railway; both are named in the privacy policy because they process requests on the operator's behalf.",
          "The operator is responsible for original content published on these pages. Converted files belong to the person who supplied them: the service does not review, publish or distribute them, and keeps them only long enough to return the result.",
        ],
      },
    ],
  },
};

export function LegalPage({ kind }: { kind: LegalKind }) {
  const doc = LEGAL[kind];
  return (
    <section className="page-hero">
      <div className="shell narrow">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>{doc.title}</span>
        </nav>
        <h1 className="page-title">{doc.title}</h1>
        <p className="lede">{doc.lede}</p>
        <div className="prose legal">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
          <p className="legal-note">Last updated {UPDATED}.</p>
        </div>
      </div>
    </section>
  );
}
