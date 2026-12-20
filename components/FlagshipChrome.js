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
    links: [
      ["Install", "/install/"],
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
  const [open, setOpen] = useState(false),
    [current, setCurrent] = useState(null);
  const root = useRef(null),
    toggle = useRef(null);
  const close = () => setOpen(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id);
      },
      { rootMargin: "-33% 0px -50% 0px" },
    );
    for (const id of ["stack", "explore", ...chapters.map((c) => c.id)]) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const outside = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header className={s.header} ref={root}>
      <nav className={`flagship-frame ${s.bar}`} aria-label="Main navigation">
        <SiteBrand dark onClick={close} />
        <div className={s.dock}>
          <a
            href="#explore"
            onClick={close}
            aria-current={current === "explore" ? "location" : undefined}
          >
            <span aria-hidden="true">✧</span>Explorer
          </a>
          {chapters.map((c) => (
            <a
              href={`#${c.id}`}
              key={c.id}
              onClick={close}
              aria-current={current === c.id ? "location" : undefined}
            >
              <span aria-hidden="true">{c.n}</span>
              {c.title}
            </a>
          ))}
        </div>
        <div className={s.tools}>
          <button
            type="button"
            ref={toggle}
            className={s.toggle}
            aria-expanded={open}
            aria-controls="btc-stack-directory"
            onClick={() => setOpen((x) => !x)}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d={open ? "M4 4l12 12M16 4L4 16" : "M2 5h16M5 10h13M8 15h10"}
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
            {open ? "Close" : "Menu"}
          </button>
          <Link
            href="/account/"
            className={s.account}
            title={account}
            onClick={close}
          >
            {account}
          </Link>
        </div>
        <div id="btc-stack-directory" className={s.directory} hidden={!open}>
          <div className={s.directoryBar}>
            <a href="#explore" onClick={close}>
              Stack explorer ↓
            </a>
            <a onClick={close} href="https://docs.btcdecoded.org/">
              Documentation ↗
            </a>
          </div>
          <div className={s.directoryGrid}>
            {chapters.map((c) => (
              <div className={s.chapter} key={c.id}>
                <a className={s.destination} href={`#${c.id}`} onClick={close}>
                  <span className={s.descriptor}>
                    {c.n} / {c.role}
                  </span>
                  <span className={s.destinationName}>
                    {c.id === "funding" ? (
                      <img
                        className={s.plebly}
                        src={c.mark}
                        alt="Plebly"
                        width="79"
                        height="35"
                      />
                    ) : (
                      <>
                        <img src={c.mark} alt="" width="25" height="23" />
                        {c.title}
                      </>
                    )}
                    <span aria-hidden="true" className={s.arrow}>
                      ↘
                    </span>
                  </span>
                </a>
                <ul className={s.links}>
                  {c.links.map(([label, href]) => (
                    <li key={href}>
                      <Destination href={href} onClick={close}>
                        {label}
                        {href.startsWith("https:") && (
                          <span aria-hidden="true">↗</span>
                        )}
                      </Destination>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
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
