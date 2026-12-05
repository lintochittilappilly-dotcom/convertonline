import { Converter } from "../components/Converter";
import { CategoryBadge, FaqList } from "../components/Chrome";
import { Glyph } from "../components/Marks";
import { reasonFor, useCapabilities } from "../lib/capabilities";
import {
  categories,
  categoriesByFamily,
  categoryBySlug,
  faqs,
  familyById,
  steps,
  targetKey,
} from "../lib/data";
import { Link } from "../lib/router";
import { NotFoundPage } from "./Site";

export function Tool({ slug }: { slug: string }) {
  const capabilities = useCapabilities();
  const category = categoryBySlug(slug);
  if (!category) return <NotFoundPage />;

  const family = familyById(category.family);
  const initial = new URLSearchParams(window.location.search).get("to") ?? undefined;
  const siblings = categoriesByFamily(category.family).filter((c) => c.slug !== category.slug);
  const elsewhere = categories.filter((c) => c.family !== category.family).slice(0, 3);
  const local = category.targets.filter((t) => t.client);
  const remote = category.targets.filter((t) => !t.client);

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
            <span aria-hidden="true">/</span>
            <span>{category.name}</span>
          </nav>

          <div className="tool-head">
            <CategoryBadge icon={category.icon} accent={category.accent} />
            <div>
              <span className="family-tag">Section · {family.name}</span>
              <h1>{category.name}</h1>
              <p className="lede">{category.detail}</p>
            </div>
          </div>

          <Converter key={`${category.slug}-${initial ?? ""}`} category={category} initialTarget={initial} />
        </div>
      </section>

      <section className="section">
        <div className="shell tool-body">
          <div className="prose">
            <h2>How to use it</h2>
            <ol className="numbered">
              {steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <span>{step.body}</span>
                </li>
              ))}
            </ol>

            <h2>Supported targets</h2>
            <p>
              {local.length > 0 ? (
                <>{local.map((t) => t.label).join(", ")} are produced in your browser. </>
              ) : null}
              {remote.length > 0
                ? `${remote.map((t) => t.label).join(", ")} are encoded on the conversion server.`
                : null}
            </p>
            <table className="mini-table">
              <thead>
                <tr>
                  <th>Target</th>
                  <th>Runs</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {category.targets.map((target) => (
                  <tr key={targetKey(target)}>
                    <td>
                      <span className="fmt">{target.label}</span>
                    </td>
                    <td>
                      <span className={target.client ? "pill pill-local" : "pill pill-server"}>
                        {target.client ? "browser" : "server"}
                      </span>
                    </td>
                    <td className="muted-cell">
                      {reasonFor(capabilities, category.slug, target) ?? target.hint ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2>Good to know</h2>
            <FaqList items={faqs.slice(0, 3)} />
          </div>

          <aside className="tool-side">
            {siblings.length > 0 && (
              <div className="panel side-panel">
                <p className="kicker">More in {family.name}</p>
                <div className="side-links">
                  {siblings.map((item) => (
                    <Link key={item.slug} to={`/convert/${item.slug}`} className="side-link">
                      <span>{item.name}</span>
                      <Glyph name="arrow" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="panel side-panel">
              <p className="kicker">Other sections</p>
              <div className="side-links">
                {elsewhere.map((item) => (
                  <Link key={item.slug} to={`/convert/${item.slug}`} className="side-link">
                    <span>{item.name}</span>
                    <Glyph name="arrow" />
                  </Link>
                ))}
                <Link to="/formats" className="side-link">
                  <span>All formats</span>
                  <Glyph name="arrow" />
                </Link>
              </div>
            </div>

            <div className="panel side-panel side-note">
              <p className="kicker">Privacy</p>
              <p>
                Browser-side conversions read the file from disk and write the result back. Nothing is
                sent anywhere and nothing is stored, because there is nothing to store it in.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
