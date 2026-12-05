import { reasonFor, useCapabilities } from "../lib/capabilities";
import { targetKey, type Category, type Target } from "../lib/data";
import { Link } from "../lib/router";
import { Glyph } from "./Marks";

export type FormatRow = { category: Category; target: Target };

export function FormatsTable({ rows }: { rows: FormatRow[] }) {
  const capabilities = useCapabilities();

  return (
    <div className="table-wrap">
      <table className="formats-table">
        <thead>
          <tr>
            <th>Target</th>
            <th>Converter</th>
            <th>Runs</th>
            <th aria-label="Open" />
          </tr>
        </thead>
        <tbody>
          {rows.map(({ category, target }) => {
            const blocked = reasonFor(capabilities, category.slug, target);
            return (
              <tr key={`${category.slug}-${targetKey(target)}`}>
                <td>
                  <span className="fmt">{target.label}</span>
                  <span className="fmt-ext">.{target.ext}</span>
                </td>
                <td>{category.name}</td>
                <td>
                  {blocked ? (
                    <span className="pill pill-off" title={blocked}>
                      unavailable
                    </span>
                  ) : (
                    <span className={target.client ? "pill pill-local" : "pill pill-server"}>
                      {target.client ? "browser" : "server"}
                    </span>
                  )}
                </td>
                <td className="cell-right">
                  <Link
                    to={`/convert/${category.slug}?to=${encodeURIComponent(targetKey(target))}`}
                    className="row-link"
                  >
                    Open
                    <Glyph name="arrow" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
