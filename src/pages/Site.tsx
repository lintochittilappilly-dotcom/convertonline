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
            freefileconvert.online is a free file conversion site covering images, audio, video,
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
            <li>Server-side formats queued to a separate conversion service running FFmpeg and an embedded PDF engine.</li>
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
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. Legal notices and data protection
            requests go to the same address.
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
