import { Converter } from "../components/Converter";
import { CategoryCard } from "../components/CategoryCard";
import { CtaBand, FaqList, SectionHead } from "../components/Chrome";
import { Glyph, Icon } from "../components/Marks";
import {
  categories,
  categoriesByFamily,
  faqs,
  families,
  stats,
  steps,
  type Family,
} from "../lib/data";
import { pairs } from "../lib/pairs";
import { Link } from "../lib/router";

function FamilyBlock({ family }: { family: Family }) {
  const items = categoriesByFamily(family.id);

  return (
    <div className="family">
      <div className="family-head">
        <span className="family-mark">
          <Icon name={family.icon} />
        </span>
        <h3 className="family-title">
          <Link to={`/sections/${family.id}`}>{family.name}</Link>
        </h3>
        <span className="family-count">
          {items.length} {items.length === 1 ? "tool" : "tools"}
        </span>
        <p className="family-blurb">{family.blurb}</p>
      </div>
      <div className="cat-grid">
        {items.map((category) => (
          <CategoryCard key={category.slug} category={category} />
        ))}
      </div>
    </div>
  );
}

export function Home() {
  const hero = categories.find((c) => c.slug === "image")!;
  const localList = categories
    .flatMap((c) => c.targets.filter((t) => t.client).map((t) => t.label))
    .filter((label, index, all) => all.indexOf(label) === index)
    .slice(0, 8);

  return (
    <>
      <section className="hero">
        <div className="shell">
          <p className="eyebrow">Free · no account · no install</p>
          <h1 className="display">
            Convert any file.
            <br />
            Every format.
            <br />
            <em>One page.</em>
          </h1>
          <p className="lede">
            Convert images, audio, video, documents, ebooks and archives — or squeeze a file down to
            size. Image and WAV conversion runs in this tab, so the file never leaves your machine.
          </p>

          <Converter category={hero} />

          <div className="chips">
            {families.map((family) => (
              <Link key={family.id} to={`/sections/${family.id}`} className="chip">
                <Icon name={family.icon} className="chip-icon" />
                {family.name}
                <span className="chip-count">{categoriesByFamily(family.id).length}</span>
              </Link>
            ))}
            <Link to="/formats" className="chip">
              <Glyph name="arrow" className="chip-icon" />
              All formats
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="shell">
          <SectionHead
            kicker="Popular conversions"
            title="The ones people search for by name."
            body="A dedicated page for each common pairing, with its own notes on what the format changes — and the converter already set to the right target."
            action={
              <Link to="/formats" className="link-arrow">
                Every format
                <Glyph name="arrow" />
              </Link>
            }
          />
          <div className="chips">
            {pairs.map((pair) => (
              <Link key={pair.slug} to={`/${pair.slug}`} className="chip">
                {pair.from} to {pair.to}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="converters">
        <div className="shell">
          <SectionHead
            kicker="01 — converters"
            title="Everything, filed by what it touches."
            body="Video sits with video, text with text. Each section holds the converters and the compression tool that belongs to it, so nothing is buried in one long list."
            action={
              <Link to="/formats" className="link-arrow">
                All supported formats
                <Glyph name="arrow" />
              </Link>
            }
          />

          <div className="families">
            {families.map((family) => (
              <FamilyBlock key={family.id} family={family} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <SectionHead
            kicker="02 — how it works"
            title="Three steps, no queue."
            body="There is no account to create and no email to confirm. The dock is the whole product."
          />
          <div className="steps">
            {steps.map((step, index) => (
              <div className="step" key={step.title}>
                <span className="step-num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <SectionHead
            kicker="03 — where it runs"
            title="Some of this is genuinely local. Some of it is not."
            body="A browser is very good at certain jobs and cannot do others at all. Rather than pretend, the site tells you which is which."
          />
          <div className="duo">
            <div className="panel panel-local">
              <p className="kicker">In your browser</p>
              <h3 className="panel-title">Nothing is uploaded</h3>
              <ul className="tick-list">
                <li>
                  <Glyph name="check" /> Images between PNG, JPG, WebP, BMP and ICO
                </li>
                <li>
                  <Glyph name="check" /> Any decodable audio track to 16-bit WAV
                </li>
                <li>
                  <Glyph name="check" /> Image compression with a live quality slider
                </li>
                <li>
                  <Glyph name="check" /> SVG minification, comments and dead space removed
                </li>
              </ul>
              <p className="panel-foot">{localList.join(" · ")}</p>
            </div>
            <div className="panel">
              <p className="kicker">On the server</p>
              <h3 className="panel-title">Needs a real encoder</h3>
              <ul className="tick-list tick-list-muted">
                <li>
                  <Glyph name="bolt" /> Video: MP4, WebM, MOV, MKV, AVI and the rest
                </li>
                <li>
                  <Glyph name="bolt" /> Audio: MP3, AAC, FLAC, OGG, Opus, M4A and AIFF
                </li>
                <li>
                  <Glyph name="bolt" /> Documents and ebooks: Word, PDF, EPUB
                </li>
                <li>
                  <Glyph name="bolt" /> Archives: ZIP, TAR, TAR.GZ
                </li>
                <li>
                  <Glyph name="bolt" /> Device and social presets, PDF merge, split and rasterising
                </li>
              </ul>
              <p className="panel-foot">
                These routes run on the local conversion service, which ships FFmpeg;
                anything it cannot encode names the missing engine. See the{" "}
                <Link to="/formats">formats page</Link> for the full list.
              </p>
            </div>
          </div>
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

      <section className="section">
        <div className="shell">
          <SectionHead
            kicker="04 — questions"
            title="The things people ask first."
            body="Short answers, no marketing padding."
            action={
              <Link to="/faq" className="link-arrow">
                Read the full FAQ
                <Glyph name="arrow" />
              </Link>
            }
          />
          <div className="faq-wrap">
            <FaqList items={faqs.slice(0, 5)} />
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
