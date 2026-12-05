import { FaqList } from "../components/Chrome";
import { Glyph } from "../components/Marks";
import { categories, faqs, SITE, stats } from "../lib/data";
import { Link } from "../lib/router";

export function FaqPage() {
  return (
    <section className="page-hero">
      <div className="shell narrow">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>FAQ</span>
        </nav>
        <h1 className="page-title">Questions, answered plainly.</h1>
        <p className="lede">
          What runs where, what happens to your files, and why some formats need a machine that is not
          your laptop.
        </p>
        <div className="faq-wrap faq-wrap-wide">
          <FaqList items={faqs} />
        </div>
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <>
      <section className="page-hero">
        <div className="shell narrow">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>About</span>
          </nav>
          <h1 className="page-title">A converter that says what it can do.</h1>
          <p className="lede">
            Most “all-in-one” converters list forty formats and deliver three. This one puts the
            browser-side work up front, labels the rest honestly, and keeps the interface out of the
            way.
          </p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="shell narrow prose">
          <h2>What this is</h2>
          <p>
            Convert Online Files is a free file conversion site covering images, audio, video,
            documents, archives, ebooks and PDFs, plus compression tools for images, documents and
            video. There is no account system, no upload history and no paid tier.
          </p>
          <p>
            The conversion layer is split in two on purpose. Raster images and uncompressed audio are
            handled with the canvas and Web Audio APIs in the browser — fast, private, and free to
            run at any volume. Everything that needs a real codec is a server job, with the cost that
            implies.
          </p>

          <h2>How it is built</h2>
          <ul>
            <li>A React interface with no runtime dependencies beyond React itself.</li>
            <li>Image encoding through a canvas: PNG, JPG and WebP via the browser, BMP and ICO written by hand.</li>
            <li>Audio decoded with the Web Audio API and written out as 16-bit PCM WAV.</li>
            <li>Server-side formats routed through a single function that is deliberately unfinished here.</li>
          </ul>

          <h2>Principles</h2>
          <p>
            <strong>Say when something is not available.</strong> A dead download button or a file
            with the wrong bytes inside it is worse than a clear message. The dock tells you whether a
            target runs locally before you press Convert.
          </p>
          <p>
            <strong>Do not keep what you do not need.</strong> Browser-side files are read from disk
            and written back; they are never sent anywhere. Server jobs are designed as upload,
            convert, respond, delete.
          </p>

          <h2>Contact</h2>
          <p>
            Questions, format requests and bug reports:{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. This rebuild ships with a placeholder
            address — point <code>SITE.email</code> in <code>src/lib/data.ts</code> at your own inbox.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="stat-row">
            {stats.map((stat) => (
              <div className="stat" key={stat.label}>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

type LegalKind = "privacy" | "disclaimer" | "imprint";

const LEGAL: Record<
  LegalKind,
  { title: string; lede: string; sections: { heading: string; paragraphs: string[] }[] }
> = {
  privacy: {
    title: "Privacy Policy",
    lede: "What is processed, where, and for how long. Short version: browser-side conversions never leave your device.",
    sections: [
      {
        heading: "Files you convert",
        paragraphs: [
          "Conversions marked “browser” happen in memory in your tab. The file is read from your disk, converted by your own browser, and offered back as a download. It is never transmitted to this site.",
          "For server-side conversions, the file is uploaded, converted and deleted when the response is written. This build does not implement the server or any storage, so no file is uploaded at all.",
        ],
      },
      {
        heading: "Data we keep",
        paragraphs: [
          "No accounts, no conversion history, no file metadata. Standard web-server logs may record an IP address and requested URL for abuse prevention; they are not joined to any file you convert.",
        ],
      },
      {
        heading: "Third parties",
        paragraphs: [
          "Web fonts are loaded from Google Fonts, which therefore sees your IP address. Advertising, if enabled on the marketing pages, is the only other third-party script.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "Because nothing is stored, there is nothing to export or erase on request. If a server worker is connected later, this page must be updated before it goes live.",
        ],
      },
    ],
  },
  disclaimer: {
    title: "Disclaimer",
    lede: "What this service is, what it is not, and where responsibility sits.",
    sections: [
      {
        heading: "No warranty",
        paragraphs: [
          "The service is provided as-is. Format support, output quality and availability can change without notice, and no guarantee is made that a conversion will suit a particular purpose.",
        ],
      },
      {
        heading: "Your files, your rights",
        paragraphs: [
          "Convert only material you own or are licensed to process. Converting a file does not grant you rights to it, and this site takes no position on what you are allowed to do with the result.",
        ],
      },
      {
        heading: "Trademarks",
        paragraphs: [
          "Format names, device names and service names are trademarks of their respective owners. They are used here only to describe compatibility, and do not imply any endorsement or partnership.",
        ],
      },
      {
        heading: "Liability",
        paragraphs: [
          "To the extent permitted by law, the operators are not liable for data loss, corrupted output or damages arising from use of the service. Keep your originals.",
        ],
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
          "Convert Online Files — an independent project. This rebuild is a reconstruction of the public interface of convertonlinefiles.com and is not affiliated with its operator.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: [`Email: ${SITE.email}. Replace this placeholder with a real, monitored address before publishing.`],
      },
      {
        heading: "Responsibility for content",
        paragraphs: [
          "The operator is responsible for original content published on these pages. Converted files belong to the person who supplied them; the service does not review, publish or distribute them.",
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
          <p className="legal-note">
            Last updated {SITE.year}. This is a template policy for the rebuild — have it reviewed
            before you publish it as your own.
          </p>
        </div>
      </div>
    </section>
  );
}

export function DonationPage() {
  const tiers = [
    { amount: "€3", label: "One coffee", body: "Covers a day of bandwidth for a busy converter." },
    { amount: "€10", label: "Server hours", body: "Pays for a few hours of the encoding worker." },
    { amount: "€25", label: "A format", body: "Funds adding and testing one new target format." },
  ];

  return (
    <section className="page-hero">
      <div className="shell narrow">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>Donation</span>
        </nav>
        <h1 className="page-title">Keep it free, keep it honest.</h1>
        <p className="lede">
          There is no paid tier and no account wall. If the tools save you time, a small contribution
          covers the parts that cost money: bandwidth, and the machines that run the heavy encoders.
        </p>

        <div className="tier-row">
          {tiers.map((tier) => (
            <div className="panel tier" key={tier.amount}>
              <span className="tier-amount">{tier.amount}</span>
              <strong>{tier.label}</strong>
              <p>{tier.body}</p>
            </div>
          ))}
        </div>

        <div className="notice notice-static">
          <Glyph name="info" className="notice-icon" />
          <div>
            <strong>No payment provider is connected in this build</strong>
            <p>
              The tiers are the intended shape of the page, not a live checkout. Wire Stripe (or any
              hosted payment link) into this component and the buttons can go in.
            </p>
          </div>
        </div>

        <div className="prose">
          <h2>Where the money goes</h2>
          <p>
            Browser-side conversions cost almost nothing — your machine does the work. Server jobs are
            different: video encoding and document rendering need CPU time, which is the one part of a
            free converter that has to be paid for.
          </p>
          <p>
            Donations fund that, and they buy new targets. Requests with a concrete example file get
            tested first, because a converter that breaks on real files is not a converter.{" "}
            <Link to="/formats">See what is supported today.</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="page-hero">
      <div className="shell narrow">
        <p className="kicker">404</p>
        <h1 className="page-title">That page is not here.</h1>
        <p className="lede">
          The link may be old, or the converter may have moved. Everything the site can do is on the
          converters list and the formats table.
        </p>
        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary">
            Back to the converter
            <Glyph name="arrow" className="btn-glyph" />
          </Link>
          <Link to="/formats" className="btn btn-ghost">
            Browse formats
          </Link>
        </div>
        <p className="notfound-list">
          {categories.slice(0, 6).map((category) => (
            <Link key={category.slug} to={`/convert/${category.slug}`}>
              {category.name}
            </Link>
          ))}
        </p>
      </div>
    </section>
  );
}
