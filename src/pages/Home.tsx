import { useEffect, useMemo, useRef, useState } from "react";
import { TEMPLATES, type Design } from "../core/design";
import { QR_TYPES, typeById } from "../core/payloads";
import { FAQ } from "../app/content";
import { Icon } from "../app/icons";
import { qrSrc, styled } from "../app/qrsrc";
import { Link, navigate } from "../app/router";
import { notify, setDesign, setType } from "../app/store";

const open = (type: string, template?: string) => {
  setType(type);
  if (template) {
    setDesign(styled(template));
    notify("Style applied. Add your content.");
  }
  navigate(`/generator?type=${type}`);
};

/** Example codes are drawn after load, which keeps the prerendered HTML small. */
function useCodes(make: () => string[]): (string | undefined)[] {
  const [codes, setCodes] = useState<string[]>([]);
  useEffect(() => setCodes(make()), []);
  return codes;
}

function Hero() {
  const [text, setText] = useState("Make everything scannable.");
  const [style, setStyle] = useState("minimal");
  const [pattern, setPattern] = useState<Design["pattern"] | "">("");
  const src = useMemo(() => {
    try {
      return qrSrc(text || " ", styled(style, pattern ? { pattern } : {}));
    } catch {
      return "";
    }
  }, [text, style, pattern]);
  return (
    <section className="hero">
      <div className="wrap">
        <div className="hero-copy">
          <p className="kicker">The smarter way to connect</p>
          <h1>Make anything scannable.</h1>
          <p className="lead">
            Create, customize and download beautiful QR codes in seconds. No
            accounts. No subscriptions. Just complete creative freedom.
          </p>
          <div className="row">
            <Link className="btn primary large" to="/generator">
              Create your QR
            </Link>
            <a className="btn large" href="#start">
              Explore possibilities
            </a>
          </div>
          <ul className="ticks">
            <li>No sign-up required</li>
            <li>Runs in your browser</li>
            <li>Free to use</li>
          </ul>
        </div>
        <div className="demo">
          <div className="scanframe">
            {src ? (
              <img
                src={src}
                alt="Live QR code of the text typed below"
                width={400}
                height={400}
              />
            ) : (
              <p>That is too long for one code.</p>
            )}
            <span className="scanline" aria-hidden="true" />
          </div>
          <label>
            Type and scan it
            <input
              value={text}
              maxLength={200}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <div className="dots" role="group" aria-label="Color style">
            {[
              "minimal",
              "digital",
              "restaurant",
              "premium",
              "creative",
              "social",
              "neon",
            ].map((id) => {
              const t = TEMPLATES.find((x) => x.id === id)!;
              return (
                <button
                  key={id}
                  className="dot"
                  aria-label={t.name}
                  title={t.name}
                  aria-pressed={style === id}
                  style={{
                    background: `linear-gradient(135deg, ${t.design.bg} 50%, ${t.design.fg} 50%)`,
                  }}
                  onClick={() => {
                    setStyle(id);
                    setPattern("");
                  }}
                />
              );
            })}
          </div>
          <div className="chips" role="group" aria-label="Pattern">
            {(["square", "rounded", "dots", "classy"] as const).map((p) => (
              <button
                key={p}
                className="chip"
                aria-pressed={pattern === p}
                onClick={() => setPattern(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Continuously moving strip of styles, with a pause control. */
function Marquee() {
  const [paused, setPaused] = useState(false);
  const codes = useCodes(() =>
    TEMPLATES.map((t) => qrSrc("Qivaro", styled(t.id))),
  );
  return (
    <section className="marquee-section" aria-labelledby="styles-h">
      <div className="wrap section-head">
        <div>
          <h2 id="styles-h">Twelve styles, ready to use</h2>
          <p className="lead">Pick one to start designing with it.</p>
        </div>
        <button
          className="btn"
          aria-pressed={paused}
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>
      <div className="marquee" data-paused={paused}>
        <div className="track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 ? true : undefined}>
              {TEMPLATES.map((t, i) => (
                <li key={t.id}>
                  <button
                    tabIndex={copy ? -1 : 0}
                    onClick={() => open("url", t.id)}
                  >
                    <img src={codes[i]} alt="" width={170} height={170} />
                    <span>{t.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

const QUICK = [
  "url",
  "wifi",
  "contact",
  "text",
  "email",
  "youtube",
  "social-media",
  "location",
  "event",
  "document",
  "phone",
];

const STORY: [string, string, string, Partial<Design>][] = [
  [
    "Add your content",
    "Choose what a scan should do: open a page, join Wi-Fi, save a contact. The code appears as you type.",
    "minimal",
    {},
  ],
  [
    "Choose your colors",
    "Start from a template or set your own. A warning appears if the contrast gets risky.",
    "corporate",
    { frame: "" },
  ],
  [
    "Shape the pattern",
    "Change the modules and the three corner markers until it looks like yours.",
    "premium",
    {},
  ],
  [
    "Add a frame",
    "A short line such as “View menu” tells people why to scan.",
    "restaurant",
    {},
  ],
  [
    "Download and test",
    "Save SVG or PDF for print, PNG for screens. Scan a proof before ordering a full run.",
    "creative",
    { frame: "Scan me" },
  ],
];

/** The preview on the left follows whichever step is on screen. */
function Story() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const images = useCodes(() =>
    STORY.map(([, , id, extra]) =>
      qrSrc("https://example.com", styled(id, extra)),
    ),
  );
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach(
          (e) =>
            e.isIntersecting &&
            setActive(Number((e.target as HTMLElement).dataset.step)),
        ),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    list.current!.querySelectorAll("li").forEach((li) => observer.observe(li));
    return () => observer.disconnect();
  }, []);
  return (
    <section className="wrap section">
      <h2>How it works</h2>
      <div className="story">
        <div className="story-view">
          <div className="story-stack">
            {STORY.map(([title], i) => (
              <img
                key={title}
                src={images[i]}
                alt={i === active ? `Example: ${title}` : ""}
                aria-hidden={i !== active}
                data-on={i === active}
              />
            ))}
          </div>
          <div className="story-bar" aria-hidden="true">
            {STORY.map((s, i) => (
              <span key={s[0]} data-on={i <= active} />
            ))}
          </div>
        </div>
        <ol ref={list}>
          {STORY.map(([title, body], i) => (
            <li key={title} data-step={i} data-on={i === active}>
              <span className="num">{i + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
              <img
                className="story-inline"
                src={images[i]}
                alt=""
                loading="lazy"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const CASES: {
  title: string;
  body: string;
  type: string;
  template: string;
  tip: string;
}[] = [
  {
    title: "Restaurant menus",
    body: "Put a code on each table and update the page behind it without reprinting.",
    type: "url",
    template: "restaurant",
    tip: "Link a page you control",
  },
  {
    title: "Business cards",
    body: "One scan saves your name, number and email straight to contacts.",
    type: "contact",
    template: "corporate",
    tip: "Keep the card short",
  },
  {
    title: "Guest Wi-Fi",
    body: "Visitors join without asking for the password.",
    type: "wifi",
    template: "digital",
    tip: "Use a guest network",
  },
  {
    title: "Events",
    body: "Posters and tickets that add the date and place to a calendar.",
    type: "event",
    template: "event",
    tip: "Set the time zone",
  },
  {
    title: "Shop windows",
    body: "Let people reach your shop after closing time.",
    type: "url",
    template: "retail",
    tip: "Print large for distance",
  },
  {
    title: "Social profiles",
    body: "Turn printed material into new followers.",
    type: "social-media",
    template: "social",
    tip: "One profile per code",
  },
  {
    title: "Classrooms",
    body: "Hand out reading lists and forms without long links.",
    type: "document",
    template: "education",
    tip: "Check sharing access",
  },
];

function Carousel() {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const images = useCodes(() =>
    CASES.map((c) => qrSrc("https://example.com", styled(c.template))),
  );
  const offset = (i: number) =>
    (track.current!.children[i] as HTMLElement).offsetLeft -
    (track.current!.children[0] as HTMLElement).offsetLeft;
  const go = (i: number) => {
    const next = (i + CASES.length) % CASES.length;
    setIndex(next);
    track.current!.scrollTo({
      left: offset(next),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };
  const onScroll = () => {
    const el = track.current!;
    if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 2) return;
    let nearest = 0;
    CASES.forEach(
      (_, i) =>
        Math.abs(offset(i) - el.scrollLeft) <
          Math.abs(offset(nearest) - el.scrollLeft) && (nearest = i),
    );
    setIndex(nearest);
  };
  return (
    <section
      className="wrap section"
      aria-roledescription="carousel"
      aria-labelledby="uses-h"
    >
      <div className="section-head">
        <div>
          <h2 id="uses-h">Where codes earn their place</h2>
          <p className="lead">Swipe, scroll or use the arrows.</p>
        </div>
        <div className="actions">
          <button
            className="btn round"
            aria-label="Previous use case"
            onClick={() => go(index - 1)}
          >
            ‹
          </button>
          <button
            className="btn round"
            aria-label="Next use case"
            onClick={() => go(index + 1)}
          >
            ›
          </button>
        </div>
      </div>
      <ul
        className="carousel"
        ref={track}
        onScroll={onScroll}
        tabIndex={0}
        aria-label="Use cases"
      >
        {CASES.map((c, i) => (
          <li key={c.title}>
            <div className="mock">
              <img
                src={images[i]}
                alt={`${c.title} example code`}
                loading="lazy"
              />
            </div>
            <h3>{c.title}</h3>
            <p>{c.body}</p>
            <p className="tag">{c.tip}</p>
            <button
              className="btn wide"
              onClick={() => open(c.type, c.template)}
            >
              Use this style
            </button>
          </li>
        ))}
      </ul>
      <div className="pager">
        {CASES.map((c, i) => (
          <button
            key={c.title}
            aria-label={`Show ${c.title}`}
            aria-current={i === index}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  );
}

function Features() {
  const items: [string, string][] = [
    ["Vector export", "SVG and PDF stay sharp from a sticker to a billboard."],
    [
      "Your logo",
      "Upload it, size it, and error correction is raised for you.",
    ],
    [
      "Scan checks",
      "Low contrast, thin margins and oversized logos are flagged.",
    ],
    [
      "Saved projects",
      "Keep designs in your browser and export them as a file.",
    ],
    ["Image tools", "Compress, resize and convert without uploading anything."],
    ["Light and dark", "Follows your device, with a switch in the header."],
  ];
  return (
    <section className="wrap section">
      <h2>More than a black-and-white square.</h2>
      <ul className="stats">
        <li>
          <strong>{QR_TYPES.length}</strong>content types
        </li>
        <li>
          <strong>{TEMPLATES.length}</strong>templates
        </li>
        <li>
          <strong>6</strong>patterns
        </li>
        <li>
          <strong>5</strong>download formats
        </li>
      </ul>
      <ul className="bento">
        {items.map(([t, b]) => (
          <li key={t}>
            <h3>{t}</h3>
            <p>{b}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Guides() {
  return (
    <section className="wrap section guides">
      <div>
        <h2>How big should you print it?</h2>
        <p>
          A common rule of thumb is a code one tenth as wide as the scanning
          distance. Dense codes need more.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Where it goes</th>
              <th scope="col">Distance</th>
              <th scope="col">Start at</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Business card</th>
              <td>20 cm</td>
              <td>2 cm</td>
            </tr>
            <tr>
              <th scope="row">Table tent or flyer</th>
              <td>40 cm</td>
              <td>4 cm</td>
            </tr>
            <tr>
              <th scope="row">Wall poster</th>
              <td>1.5 m</td>
              <td>15 cm</td>
            </tr>
            <tr>
              <th scope="row">Shop window or banner</th>
              <td>3 m</td>
              <td>30 cm</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div>
        <h2>Static or dynamic?</h2>
        <p>
          Qivaro makes static codes. Here is what that means before you print.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Question</th>
              <th scope="col">Static (Qivaro)</th>
              <th scope="col">Dynamic services</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Change destination later</th>
              <td>No</td>
              <td>Yes</td>
            </tr>
            <tr>
              <th scope="row">Scan statistics</th>
              <td>No</td>
              <td>Usually</td>
            </tr>
            <tr>
              <th scope="row">Relies on a redirect service</th>
              <td>No</td>
              <td>Yes</td>
            </tr>
            <tr>
              <th scope="row">Account needed</th>
              <td>No</td>
              <td>Usually</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Home() {
  const root = useRef<HTMLDivElement>(null);
  // Sections below the fold ease in once. Without JavaScript they are simply visible.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.remove("waiting");
          observer.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -60px 0px" },
    );
    root
      .current!.querySelectorAll(":scope > section:not(.hero)")
      .forEach((s) => {
        if (s.getBoundingClientRect().top > innerHeight) {
          s.classList.add("reveal", "waiting");
          observer.observe(s);
        }
      });
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={root}>
      <Hero />
      <section className="wrap section" id="start">
        <h2>Start with what you want to share.</h2>
        <ul className="tiles">
          {QUICK.map((id) => (
            <li key={id}>
              <Link to={`/generator?type=${id}`} onClick={() => setType(id)}>
                <Icon name={id} />
                <strong>{typeById(id).label}</strong>
                <span>{typeById(id).blurb}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link to="/qr-code">
              <Icon name="advanced" />
              <strong>More types</strong>
              <span>SMS, video, apps and raw data.</span>
            </Link>
          </li>
        </ul>
      </section>
      <Marquee />
      <Story />
      <Carousel />
      <section className="wrap section">
        <div className="closing">
          <p className="help">More from Qivaro</p>
          <h2>Need to optimize your images first?</h2>

          <h3>ImageKitly — Free Online Image Toolkit</h3>
          <p>
            Compress, resize, and convert images privately in your browser with
            ImageKitly—no upload or sign-up required.
          </p>
          <a
            className="btn"
            href="https://imagekitly.asmin-stha77.workers.dev/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open ImageKitly ↗
          </a>
        </div>
      </section>

     
      <Features />
      <Guides />
      <section className="band">
        <div className="wrap">
          <h2>Your data stays with you.</h2>
          <p>
            Qivaro processes QR creations directly in your browser. No account
            is required to generate and download your codes. Websites you link
            to are outside Qivaro's control.
          </p>
          <Link className="btn" to="/privacy-policy">
            Read the privacy policy
          </Link>
        </div>
      </section>
      <section className="wrap section narrow">
        <h2>Questions people ask</h2>
        {FAQ.flatMap((g) => g.items)
          .slice(0, 8)
          .map(([q, a]) => (
            <details className="panel" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        <p>
          <Link to="/faq">Read all answers</Link>
        </p>
      </section>
      <section className="wrap section">
        <div className="closing">
          <h2>One scan can change everything.</h2>
          <p>Your first code takes a link and a click.</p>
          <Link className="btn large" to="/generator">
            Create your QR code
          </Link>
        </div>
      </section>
    </div>
  );
}
