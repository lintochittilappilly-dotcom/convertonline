import { CategoryCard } from "../components/CategoryCard";
import { CtaBand, SectionHead } from "../components/Chrome";
import { FormatsTable, type FormatRow } from "../components/FormatsTable";
import { Glyph, Icon } from "../components/Marks";
import { categoriesByFamily, families } from "../lib/data";
import { Link } from "../lib/router";
import { NotFoundPage } from "./Site";

export function SectionPage({ id }: { id: string }) {
  const family = families.find((f) => f.id === id);
  if (!family) return <NotFoundPage />;

  const items = categoriesByFamily(family.id);
  const rows: FormatRow[] = items.flatMap((category) =>
    category.targets.map((target) => ({ category, target })),
  );
  const localCount = rows.filter((row) => row.target.client).length;

  const summary =
    localCount === 0
      ? `None convert in your browser — all ${rows.length} run on the conversion server.`
      : localCount === rows.length
        ? `All ${rows.length} convert in the browser; no file leaves your machine.`
        : `${localCount} of ${rows.length} convert in the browser; the rest run on the conversion server.`;

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/formats">Formats</Link>
            <span aria-hidden="true">/</span>
            <span>{family.name}</span>
          </nav>

          <div className="section-heading">
            <span className="family-mark family-mark-lg">
              <Icon name={family.icon} />
            </span>
            <div>
              <p className="kicker">Section</p>
              <h1 className="page-title">{family.name}</h1>
              <p className="lede">{family.blurb}</p>
            </div>
          </div>

          <div className="chips">
            {families.map((item) => (
              <Link
                key={item.id}
                to={`/sections/${item.id}`}
                className={item.id === family.id ? "chip is-current" : "chip"}
              >
                <Icon name={item.icon} className="chip-icon" />
                {item.name}
                <span className="chip-count">{categoriesByFamily(item.id).length}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-cards">
        <div className="shell">
          <div className="cat-grid">
            {items.map((category) => (
              <CategoryCard key={category.slug} category={category} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="shell">
          <SectionHead
            kicker={`${family.name} — formats`}
            title={`${rows.length} targets in this section.`}
            body={summary}
            action={
              <Link to="/formats" className="link-arrow">
                Every format on the site
                <Glyph name="arrow" />
              </Link>
            }
          />
          <div className="section-table">
            <FormatsTable rows={rows} />
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
