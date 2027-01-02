import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SiteBrand from "./SiteBrand";
import s from "./FlagshipChrome.module.css";

const chapters = [
  {
    id: "node",
    n: "01",
    title: "BLVM",
    role: "The node",
    mark: "/assets/blvm-node-mark.svg",
    art: "/assets/blvm-glasswave.webp",
    links: [
      ["Install", "/install/"],
      ["Releases", "/blvm/releases/"],
      ["Why BLVM?", "/whyblvm/"],
      ["Architecture", "/architecture/"],
      ["FAQ", "/faq/"],
      ["Manual", "https://docs.btcdecoded.org/blvm/"],
    ],
  },
  {
    id: "index",
    n: "02",
    title: "Intelligence",
    role: "The index",
    mark: "/assets/stack/intelligence-mark.svg",
    art: "/assets/stack/intelligence-archive.webp",
    links: [
      ["Overview", "/intelligence/"],
      ["Docs", "https://docs.btcdecoded.org/intelligence/"],
      ["Skills", "/skills/"],
      ["Plans", "/pricing/"],
    ],
  },
  {
    id: "funding",
    n: "03",
    title: "Plebly",
    role: "The funding",
    mark: "/assets/stack/plebly-wordmark.png",
    art: "/assets/stack/plebly-funding.webp",
    links: [
      ["Browse projects", "https://plebly.fund/#projects"],
      ["How Plebly works", "https://plebly.fund/about"],
      ["Bitcoin Commons", "https://thebitcoincommons.org"],
    ],
  },
];
const resources = [
  ["Install BLVM", "/install/"],
  ["Why BLVM?", "/whyblvm/"],
  ["Architecture", "/architecture/"],
  ["Intelligence", "/intelligence/"],
  ["Plebly", "https://plebly.fund/#projects"],
  ["Plans", "/pricing/"],
  ["Account", "/account/"],
  ["Terms", "/terms/"],
  ["Privacy", "/privacy/"],
  ["Third-party", "/third-party/"],
  ["Security", "/security/"],
  ["Bitcoin Commons", "https://thebitcoincommons.org"],
  ["GitHub", "https://github.com/BTCDecoded"],
  ["X", "https://x.com/DecodeBitcoin"],
  ["Substack", "https://btccommons.substack.com"],
];

function Destination({ href, children, ...props }) {
  return href.startsWith("/") ? (
    <Link href={href} {...props}>
      {children}
    </Link>
  ) : (
    <a href={href} {...props}>
      {children}
    </a>
  );
}
export function FlagshipHeader({ account = "Account" }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("stack");
  const root = useRef(null);
  const toggle = useRef(null);
  const close = () => setOpen(false);
  const location = chapters.find((c) => c.id === current);

  useEffect(() => {
    const targets = ["stack", ...chapters.map((c) => c.id)]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    let frame = 0;
    function update() {
      frame = 0;
      const marker = window.innerHeight * 0.42;
      const here = targets.find((target) => {
        const bounds = target.getBoundingClientRect();
        return bounds.top <= marker && bounds.bottom > marker;
      });
      if (here) setCurrent(here.id);
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    window.addEventListener("hashchange", queue);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      window.removeEventListener("hashchange", queue);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (event) => {
      if (event.key !== "Escape") return;
      close();
      toggle.current?.focus();
    };
    const outside = (event) => {
      if (!root.current?.contains(event.target)) close();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  return (
    <header
      className={s.header}
      ref={root}
      data-location={current}
      data-open={open}
    >
      <nav
        className={`flagship-frame ${s.bar}`}
        aria-label="Main navigation"
        onBlur={(e) => {
          if (
            open &&
            e.relatedTarget &&
            !e.currentTarget.contains(e.relatedTarget)
          )
            close();
        }}
      >
        <SiteBrand dark onClick={close} />
        <div className={s.dock}>
          {chapters.map((c) => (
            <a
              key={c.id}
              href={`#${c.id}`}
              onClick={close}
              aria-current={current === c.id ? "location" : undefined}
            >
              <span aria-hidden="true">{c.n}</span>
              {c.title}
            </a>
          ))}
        </div>
        <div className={s.tools}>
          <span className={s.location} aria-hidden="true">
            <span>{location ? location.n : "00"}</span>
            <i />
            03
          </span>
          <button
            type="button"
            ref={toggle}
            className={s.toggle}
            aria-expanded={open}
            aria-controls="btc-stack-directory"
            onClick={() => setOpen((value) => !value)}
          >
            <span>{open ? "Close" : "Menu"}</span>
            <svg
              width="22"
              height="18"
              viewBox="0 0 22 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d={open ? "M5 3l12 12M17 3L5 15" : "M1 6h20M10 12h11"}
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="square"
              />
            </svg>
          </button>
        </div>
        <div className={s.track} aria-hidden="true">
          {chapters.map((c) => (
            <span key={c.id} data-lit={current === c.id} />
          ))}
        </div>
        <div id="btc-stack-directory" className={s.directory} hidden={!open}>
          {open && (
            <>
              <div className={s.directoryHead}>
                <a className={s.directoryHeading} href="#stack" onClick={close}>
                  The stack<span aria-hidden="true"> ↗</span>
                </a>
                <span className={s.directoryLabel}>01 — 03</span>
              </div>
              <div className={s.directoryGrid}>
                {chapters.map((c) => (
                  <div className={s.chapter} key={c.id} data-layer={c.id}>
                    <a
                      className={s.destination}
                      href={`#${c.id}`}
                      onClick={close}
                      aria-current={current === c.id ? "location" : undefined}
                    >
                      <img
                        className={s.chapterArt}
                        src={c.art}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                      <span className={s.descriptor}>
                        {c.n} <i /> {c.role}
                      </span>
                      <span className={s.destinationName}>
                        {c.id === "funding" ? (
                          <img
                            className={s.plebly}
                            src={c.mark}
                            alt="Plebly"
                            width="88"
                            height="40"
                          />
                        ) : (
                          <>
                            <img src={c.mark} alt="" width="24" height="23" />
                            {c.title}
                          </>
                        )}
                      </span>
                      <span aria-hidden="true" className={s.arrow}>
                        ↘
                      </span>
                    </a>
                    <ul className={s.links}>
                      {c.links.map(([label, href]) => (
                        <li key={href}>
                          <Destination href={href} onClick={close}>
                            {label}
                          </Destination>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className={s.directoryUtility}>
                <a href="https://docs.btcdecoded.org/" onClick={close}>
                  Documentation <span aria-hidden="true">↗</span>
                </a>
                <Link href="/account/" title={account} onClick={close}>
                  {account} <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function FlagshipFooter() {
  return (
    <footer className={s.footer}>
      <div className={`flagship-frame ${s.footerInner}`}>
        <div className={s.footerBar}>
          <span className={s.copyright}>© 2026 BTCDecoded</span>
          <nav className={s.utility} aria-label="Footer quick links">
            <a href="https://docs.btcdecoded.org/">Docs</a>
            <Link href="/support/">Support</Link>
          </nav>
          <a className={s.back} href="#stack" aria-label="Back to the stack">
            ↑
          </a>
        </div>
        <details className={s.details}>
          <summary>
            Resources <span aria-hidden="true">+</span>
          </summary>
          <nav className={s.resourceList} aria-label="All site links">
            {resources.map(([label, href]) => (
              <Destination key={href} href={href}>
                {label}
              </Destination>
            ))}
          </nav>
        </details>
      </div>
    </footer>
  );
}
