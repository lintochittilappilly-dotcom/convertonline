import { useMemo, useState } from "react";
import { FormatsTable, type FormatRow } from "../components/FormatsTable";
import { Glyph, Icon } from "../components/Marks";
import { categories, families } from "../lib/data";
import { Link } from "../lib/router";

export function Formats() {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const all: FormatRow[] = categories.flatMap((category) =>
      category.targets.map((target) => ({ category, target })),
    );
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? all.filter((row) =>
          `${row.category.name} ${row.target.label} ${row.target.ext} ${
            row.target.client ? "browser" : "server"
          }`
            .toLowerCase()
            .includes(needle),
        )
      : all;

    return families
      .map((family) => ({
        family,
        rows: filtered.filter((row) => row.category.family === family.id),
      }))
      .filter((group) => group.rows.length > 0);
  }, [query]);

  const shown = groups.reduce((total, group) => total + group.rows.length, 0);
  const localCount = groups
    .flatMap((group) => group.rows)
    .filter((row) => row.target.client).length;

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Formats</span>
          </nav>
          <h1 className="page-title">Every format, in its section.</h1>
          <p className="lede">
            {shown} targets across {groups.length} sections. Each row opens the tool with that target
            already selected.
          </p>

          <div className="search-row">
            <label className="search-field">
              <Glyph name="search" className="search-icon" />
              <input
                type="search"
                value={query}
                placeholder="Search a format — png, epub, wav, mp4…"
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search formats"
              />
            </label>
            <span className="search-meta">
              {shown} shown · {localCount} in-browser
            </span>
          </div>

          {groups.length > 1 && (
            <div className="chips chips-tight">
              {groups.map(({ family, rows }) => (
                <a key={family.id} href={`#formats-${family.id}`} className="chip">
                  <Icon name={family.icon} className="chip-icon" />
                  {family.name}
                  <span className="chip-count">{rows.length}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-tight">
        <div className="shell">
          {groups.length === 0 ? (
            <p className="empty">Nothing matches “{query}”. Try a shorter word, or browse the list.</p>
          ) : (
            groups.map(({ family, rows }) => (
              <div className="formats-group" key={family.id} id={`formats-${family.id}`}>
                <div className="formats-group-head">
                  <span className="family-mark family-mark-sm">
                    <Icon name={family.icon} />
                  </span>
                  <h2>
                    <Link to={`/sections/${family.id}`}>{family.name}</Link>
                  </h2>
                  <span className="formats-group-count">
                    {rows.length} {rows.length === 1 ? "format" : "formats"}
                  </span>
                </div>
                <FormatsTable rows={rows} />
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
