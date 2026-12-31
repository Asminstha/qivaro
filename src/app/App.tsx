import { useEffect, useRef, useState } from "react";
import { QR_TYPES, typeById } from "../core/payloads";
import { GeneratorWorkspace } from "../pages/Generator";
import { History, Templates } from "../pages/Library";
import { Home } from "../pages/Home";
import { ImageTools } from "../pages/ImageTools";
import { ARTICLES, FAQ, LANDING } from "./content";
import { DETAILS } from "./details";
import { Link, usePath } from "./router";
import { routeMeta } from "./routes";
import { Toast } from "./ui";

const NAV: [string, string][] = [
  ["/generator", "Generator"],
  ["/templates", "Templates"],
  ["/image-tools", "Image tools"],
  ["/features", "Features"],
];

function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M2 2h24v24H2zM8 8v12h12V8z"
        />
        <path className="logo-accent" d="M17 17h8v8h5v5h-8v-5h-5z" />
      </svg>
      Qivaro
    </span>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState("dark");
  useEffect(
    () => setTheme(document.documentElement.dataset.theme || "dark"),
    [],
  );
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      className="btn ghost theme"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("qivaro-theme", next);
        } catch {
          /* preference only */
        }
        setTheme(next);
      }}
    >
      {next === "light" ? "Light" : "Dark"}
      <span className="sr"> theme</span>
    </button>
  );
}

function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <header
      className="top"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="wrap bar">
        <Link to="/" aria-label="Qivaro home">
          <Logo />
        </Link>
        <nav id="nav" aria-label="Main" data-open={open}>
          {NAV.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              aria-current={path.startsWith(to) ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
          <Link to="/history" className="only-mobile">
            Saved projects
          </Link>
        </nav>
        <ThemeToggle />
        <Link className="btn primary cta" to="/generator">
          Create QR
        </Link>
        <button
          className="btn ghost burger"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
      </div>
      <ScrollProgress />
    </header>
  );
}

function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      // clientHeight excludes a horizontal scrollbar; the clamp stops the bar ever widening the page.
      const max =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      bar.current!.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return <div className="progress" ref={bar} aria-hidden="true" />;
}

function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => setShow(scrollY > 900);
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return show ? (
    <button
      className="btn round to-top"
      aria-label="Back to top"
      onClick={() => scrollTo({ top: 0 })}
    >
      ↑
    </button>
  ) : null;
}

function Footer() {
  const col = (title: string, links: [string, string][]) => (
    <nav aria-label={title}>
      <h2>{title}</h2>
      {links.map(([to, l]) => (
        <Link key={to} to={to}>
          {l}
        </Link>
      ))}
    </nav>
  );
  return (
    <footer>
      <div className="wrap columns-footer">
        <div>
          <Logo />
          <p>
            Static QR codes made in your browser. No account and no scan
            tracking.
          </p>
        </div>
        {col("Product", [
          ...NAV,
          ["/history", "Saved projects"],
          ["/qr-code", "All QR types"],
        ])}
        {col("Resources", [
          ["/how-to-use", "How to use"],
          ["/faq", "FAQ"],
          ["/about", "About"],
        ])}
        {col("Legal", [
          ["/privacy-policy", "Privacy"],
          ["/terms-of-use", "Terms"],
        ])}
      </div>
      <p className="wrap help">
        © {new Date().getFullYear()} Qivaro · Built by{" "}
        <a
          href="https://asminstha.com.np"
          target="_blank"
          rel="noopener noreferrer"
        >
          Asmin Shrestha
        </a>
      </p>
    </footer>
  );
}

function Page({ path }: { path: string }) {
  if (path === "/") return <Home />;
  if (path === "/generator")
    return (
      <div className="wide-wrap">
        <GeneratorWorkspace heading />
      </div>
    );
  if (path === "/templates") return <Templates />;
  if (path === "/history") return <History />;
  if (path === "/image-tools") return <ImageTools />;
  const tool = path.match(/^\/image-tools\/(compress|resize|convert)$/)?.[1];
  if (tool)
    return (
      <ImageTools key={tool} mode={tool as "compress" | "resize" | "convert"} />
    );

  if (path === "/faq")
    return (
      <div className="wrap section narrow">
        <h1>Frequently asked questions</h1>
        {FAQ.map((g) => (
          <section key={g.group}>
            <h2>{g.group}</h2>
            {g.items.map(([q, a]) => (
              <div key={q}>
                <h3>{q}</h3>
                <p>{a}</p>
              </div>
            ))}
          </section>
        ))}
      </div>
    );

  if (path === "/qr-code")
    return (
      <div className="wrap section">
        <h1>QR code types</h1>
        <ul className="index">
          {QR_TYPES.filter((t) => LANDING[t.id]).map((t) => (
            <li key={t.id}>
              <Link to={`/qr-code/${t.id}`}>
                <strong>{t.label}</strong>
                <span>{t.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );

  const slug = path.match(/^\/qr-code\/([a-z-]+)$/)?.[1];
  const landing = slug ? LANDING[slug] : undefined;
  if (slug && landing)
    return (
      <>
        <div className="wrap section intro">
          <h1>{landing[0]}</h1>
          <p className="lead">{landing[1]}</p>
          <p>
            {landing[2]} {typeById(slug).note}
          </p>
          <p>
            <Link to="/how-to-use">How to make codes that scan</Link> or{" "}
            <Link to="/qr-code">see other types</Link>.
          </p>
        </div>
        <div className="wide-wrap">
          <GeneratorWorkspace key={slug} initialType={slug} />
        </div>
        <div className="wrap section narrow">
          <h2>When to use it</h2>
          <p>{DETAILS[slug]!.use}</p>
          <h2>Before you print</h2>
          <ul className="bullets">
            {DETAILS[slug]!.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <h2>Common questions</h2>
          {DETAILS[slug]!.faq.map(([q, a]) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </>
    );

  const article = ARTICLES[path];
  if (article)
    return (
      <article className="wrap section narrow">
        <h1>{article.title}</h1>
        <p className="lead">{article.lead}</p>
        {article.sections.map(([h, ps]) => (
          <section key={h}>
            <h2>{h}</h2>
            {ps.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
        <Link className="btn primary" to="/generator">
          Create a QR code
        </Link>
      </article>
    );

  return (
    <div className="wrap section narrow">
      <h1>Page not found</h1>
      <p>The address may be mistyped, or the page has moved.</p>
      <Link className="btn primary" to="/">
        Go to the homepage
      </Link>
    </div>
  );
}

export function App({ initialPath }: { initialPath: string }) {
  const path = usePath(initialPath);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    document.title = routeMeta(path).title;
    const update = () => setOffline(!navigator.onLine);
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
    };
  }, [path]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header path={path} />
      {offline && (
        <p className="offline" role="status">
          You are offline. Loaded tools keep working, but new pages may not
          load.
        </p>
      )}
      <main id="main" tabIndex={-1}>
        <Page path={path} />
      </main>
      <Footer />
      <BackToTop />
      <Toast />
    </>
  );
}
