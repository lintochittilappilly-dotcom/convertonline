import { Converter } from "../components/Converter";
import { CategoryBadge, FaqList } from "../components/Chrome";
import { Glyph } from "../components/Marks";
import { categoryBySlug, targetKey } from "../lib/data";
import { pairBySlug } from "../lib/pairs";
import { Link } from "../lib/router";
import { NotFoundPage } from "./Site";

/**
 * A single conversion pair — `/png-to-jpg`, `/pdf-to-word` — with the converter
 * already pointed at that target. The copy, FAQ and metadata come from
 * `src/lib/pairs.ts`; this file only decides how they are laid out.
 */
export function PairPage({ slug }: { slug: string }) {
  const pair = pairBySlug(slug);
  const category = pair ? categoryBySlug(pair.category) : undefined;
  if (!pair || !category) return <NotFoundPage />;

  const target = category.targets.find((item) => targetKey(item) === pair.target);
  const related = pair.related
    .map((item) => pairBySlug(item))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/convert/${category.slug}`}>{category.name}</Link>
            <span aria-hidden="true">/</span>
            <span>
              {pair.from} to {pair.to}
            </span>
          </nav>

          <div className="tool-head">
            <CategoryBadge icon={category.icon} accent={category.accent} />
            <div>
              <span className="family-tag">
                {pair.from} → {pair.to}
              </span>
              <h1>
                {pair.from} to {pair.to} Converter
              </h1>
              <p className="lede">{pair.lede}</p>
            </div>
          </div>

          <Converter
            key={`${pair.slug}-${pair.target}`}
            category={category}
            initialTarget={pair.target}
          />
        </div>
      </section>

      <section className="section section-tight">
        <div className="shell tool-body">
          <div className="prose">
            {pair.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}

            {pair.sections.map((section) => (
              <div key={section.heading}>
                <h2>{section.heading}</h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            ))}

            <h2>
              How to convert {pair.from} to {pair.to}
            </h2>
            <ol className="numbered">
              {pair.steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <span>{step.body}</span>
                </li>
              ))}
            </ol>

            <h2>Questions about {pair.from} to {pair.to}</h2>
            <FaqList items={pair.faqs} />
          </div>

          <aside className="tool-side">
            <div className="panel side-panel">
              <p className="kicker">At a glance</p>
              <table className="mini-table">
                <tbody>
                  {pair.facts.map((fact) => (
                    <tr key={fact.label}>
                      <th scope="row">{fact.label}</th>
                      <td className="muted-cell">{fact.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {related.length > 0 && (
              <div className="panel side-panel">
                <p className="kicker">Related conversions</p>
                <div className="side-links">
                  {related.map((item) => (
                    <Link key={item.slug} to={`/${item.slug}`} className="side-link">
                      <span>
                        {item.from} to {item.to}
                      </span>
                      <Glyph name="arrow" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="panel side-panel">
              <p className="kicker">More formats</p>
              <div className="side-links">
                <Link to={`/convert/${category.slug}`} className="side-link">
                  <span>{category.name}</span>
                  <Glyph name="arrow" />
                </Link>
                <Link to="/formats" className="side-link">
                  <span>All supported formats</span>
                  <Glyph name="arrow" />
                </Link>
              </div>
            </div>

            <div className="panel side-panel side-note">
              <p className="kicker">{target?.client ? "Privacy" : "What happens to the file"}</p>
              <p>
                {target?.client
                  ? `This conversion runs in your browser: the ${pair.fromExt.toUpperCase()} is read from disk and written back as ${pair.to}. Nothing is uploaded and nothing is stored.`
                  : `The ${pair.from} file is uploaded to the conversion service, converted, and the working copy is deleted after your download or within 15 minutes — whichever comes first.`}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
