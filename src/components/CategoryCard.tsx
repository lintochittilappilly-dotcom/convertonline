import { useState } from "react";
import { targetKey, type Category } from "../lib/data";
import { Link, navigate } from "../lib/router";
import { CategoryBadge } from "./Chrome";

export function CategoryCard({ category }: { category: Category }) {
  const [ext, setExt] = useState(targetKey(category.targets[0]));

  return (
    <article className="cat-card">
      <div className="cat-top">
        <CategoryBadge icon={category.icon} accent={category.accent} />
        <span className="cat-count">
          {category.targets.length} {category.targets.length === 1 ? "target" : "targets"}
        </span>
      </div>
      <div>
        <h3>
          <Link to={`/convert/${category.slug}`}>{category.name}</Link>
        </h3>
        <p>{category.blurb}</p>
      </div>
      <div className="cat-actions">
        <select
          value={ext}
          aria-label={`Target format for ${category.name}`}
          onChange={(event) => setExt(event.target.value)}
        >
          {category.targets.map((target) => (
            <option value={targetKey(target)} key={targetKey(target)}>
              {target.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => navigate(`/convert/${category.slug}?to=${encodeURIComponent(ext)}`)}
        >
          Go
        </button>
      </div>
    </article>
  );
}
