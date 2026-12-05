import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { categoriesByFamily, families, SITE, type CategoryIcon } from "../lib/data";
import { Link, usePath } from "../lib/router";
import { BrandMark, Glyph, Icon } from "./Marks";

const HOME = { to: "/", label: "Home" };
const NAV = [
  { to: "/formats", label: "Formats" },
  { to: "/faq", label: "FAQ" },
  { to: "/about", label: "About" },
];
const ALL_NAV = [HOME, ...NAV];

function SectionsMenu() {
  const path = usePath();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const onSectionPage = path.startsWith("/sections/");

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="nav-section-wrap" ref={ref}>
      <button
        type="button"
        className={open || onSectionPage ? "nav-link nav-trigger is-active" : "nav-link nav-trigger"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        Sections
        <Glyph name="arrow" className="nav-chevron" />
      </button>

      {open && (
        <div className="sections-menu">
          {families.map((family) => (
            <Link key={family.id} to={`/sections/${family.id}`} className="sections-menu-item">
              <Icon name={family.icon} className="sections-menu-icon" />
              <span>{family.name}</span>
              <em>{categoriesByFamily(family.id).length}</em>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const path = usePath();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link to="/" className="brand">
          <BrandMark />
          <span>
            freefileconvert<span className="brand-dim">.online</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          <Link to={HOME.to} className={path === HOME.to ? "nav-link is-active" : "nav-link"}>
            {HOME.label}
          </Link>

          <SectionsMenu />

          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={path === item.to ? "nav-link is-active" : "nav-link"}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <Link to="/convert/compress-image" className="btn btn-dark btn-sm header-cta">
            Compress a file
            <Glyph name="arrow" className="btn-glyph" />
          </Link>
          <button
            type="button"
            className="menu-btn"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <Glyph name={open ? "close" : "plus"} />
          </button>
        </div>
      </div>

      {open && (
        <div className="mobile-nav">
          <div className="shell">
            {ALL_NAV.map((item) => (
              <Link key={item.to} to={item.to} className="mobile-link">
                {item.label}
              </Link>
            ))}

            <p className="mobile-heading">Sections</p>
            {families.map((family) => (
              <Link key={family.id} to={`/sections/${family.id}`} className="mobile-link mobile-sublink">
                <Icon name={family.icon} className="mobile-sublink-icon" />
                <span>{family.name}</span>
                <em>{categoriesByFamily(family.id).length}</em>
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <div className="footer-brand">
            <BrandMark />
            <span>freefileconvert.online</span>
          </div>
          <p className="footer-blurb">
            A free converter for the formats you actually use. Image and audio work happens in your
            own browser tab; heavier work is queued for a conversion server.
          </p>
          <a href={`mailto:${SITE.email}`} className="footer-mail">
            {SITE.email}
          </a>
        </div>

        <div>
          <p className="footer-title">Sections</p>
          <div className="footer-sections">
            {families.map((family) => {
              const items = categoriesByFamily(family.id);
              return (
                <div className="footer-section" key={family.id}>
                  <Link to={`/sections/${family.id}`} className="footer-section-title">
                    <Icon name={family.icon} className="footer-section-icon" />
                    {family.name}
                    <span>{items.length}</span>
                  </Link>
                  <div className="footer-section-links">
                    {items.map((category) => (
                      <Link key={category.slug} to={`/convert/${category.slug}`}>
                        {category.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="footer-site">
          <p className="footer-title">Site</p>
          <div className="footer-links">
            <Link to="/formats">All formats</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/about">About</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/cookies">Cookies</Link>
            <Link to="/disclaimer">Disclaimer</Link>
            <Link to="/imprint">Imprint</Link>
          </div>
        </div>
      </div>

      <div className="shell footer-bottom">
        <span>© {SITE.year} freefileconvert.online. All rights reserved.</span>
        <span>Browser-side conversions never leave your device. No accounts, no stored files.</span>
      </div>
    </footer>
  );
}

export function SectionHead({
  kicker,
  title,
  body,
  action,
}: {
  kicker: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        <p className="kicker">{kicker}</p>
        <h2 className="section-title">{title}</h2>
      </div>
      <div className="section-head-side">
        {body && <p>{body}</p>}
        {action}
      </div>
    </div>
  );
}

export function CategoryBadge({ icon, accent }: { icon: CategoryIcon; accent: string }) {
  return (
    <span className="mark" style={{ "--mark": accent } as CSSProperties}>
      <Icon name={icon} />
    </span>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq-list">
      {items.map((item) => (
        <details className="faq" key={item.q}>
          <summary>
            <span>{item.q}</span>
            <Glyph name="plus" className="plus" />
          </summary>
          <p>{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="section section-cta">
      <div className="shell">
        <div className="cta-band">
          <div>
            <p className="kicker">No account, no queue</p>
            <h2 className="cta-title">Nothing to install. Nothing to sign up for.</h2>
            <p className="cta-sub">
              Drop a file and see the result in the same tab. Images and WAV audio convert on your
              own machine.
            </p>
          </div>
          <Link to="/convert/image" className="btn btn-primary">
            Open the converter
            <Glyph name="arrow" className="btn-glyph" />
          </Link>
        </div>
      </div>
    </section>
  );
}
