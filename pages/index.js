import Head from "next/head";
import Link from "next/link";
import { useEffect } from "react";
import StackExplorer from "../components/StackExplorer";
import styles from "../components/FlagshipStack.module.css";

const chapters = [
  {
    id: "node",
    number: "01",
    name: "BLVM",
    role: "The node",
    mark: "/assets/blvm-node-mark.svg",
    art: "/assets/blvm-glasswave.webp",
    title: ["Bitcoin.", "Verified by you."],
    description:
      "Run an independent Bitcoin full node built to the Bitcoin Commons specification.",
    primary: ["/install/", "Install BLVM"],
    secondary: ["https://github.com/BTCDecoded/blvm/releases", "Release notes"],
    next: ["index", "The index"],
  },
  {
    id: "index",
    number: "02",
    name: "Intelligence",
    role: "The index",
    mark: "/assets/stack/intelligence-mark.svg",
    art: "/assets/stack/intelligence-archive.webp",
    title: ["Search.", "Read. Verify."],
    description:
      "Search Bitcoin’s public record, from proposals and source code to mailing lists and the original discussions. Follow every answer back to its source.",
    primary: ["/intelligence/", "Explore Intelligence"],
    secondary: ["https://docs.btcdecoded.org/intelligence/", "Read the docs"],
    next: ["funding", "The funding"],
  },
  {
    id: "funding",
    number: "03",
    name: "Plebly",
    role: "The funding",
    mark: "/assets/stack/plebly-wordmark.png",
    art: "/assets/stack/plebly-funding.webp",
    title: ["Fund open", "Bitcoin work."],
    description:
      "Discover public Bitcoin projects and bounties on Plebly, an independent funding platform.",
    primary: ["https://plebly.fund/#projects", "Explore projects"],
    secondary: ["https://plebly.fund/about", "How Plebly works"],
    next: ["stack", "Back to the stack"],
  },
];

function useChapterReveal() {
  useEffect(() => {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver !== "function"
    )
      return;
    const nodes = [...document.querySelectorAll("[data-chapter-motion]")];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.dataset.entered = "true";
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.17 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
}

function Action({ item, primary = false }) {
  const [href, label] = item;
  const cls = primary ? styles.primary : styles.secondary;
  const contents = (
    <>
      {label} <span aria-hidden="true">↗</span>
    </>
  );
  if (href.startsWith("/"))
    return (
      <Link className={cls} href={href}>
        {contents}
      </Link>
    );
  return (
    <a className={cls} href={href}>
      {contents}
    </a>
  );
}

export default function IndexPage() {
  useChapterReveal();
  return (
    <>
      <Head>
        <meta name="theme-color" content="#0b0b0b" />
        <link
          rel="preload"
          href="/assets/stack/meet-the-stack.webp"
          as="image"
          media="(min-width: 741px)"
        />
        <link
          rel="preload"
          href="/assets/stack/meet-the-stack-mobile.webp"
          as="image"
          media="(max-width: 740px)"
        />
      </Head>
      <div className={styles.story}>
        <section
          className={`${styles.scene} ${styles.intro}`}
          id="stack"
          data-scene
          aria-labelledby="stack-heading"
        >
          <div className={`flagship-frame ${styles.inner}`}>
            <div className={styles.copy}>
              <h1 className={styles.display} id="stack-heading">
                Meet the stack
              </h1>
            </div>
            <div className={styles.figure} aria-hidden="true">
              <picture>
                <source
                  media="(max-width: 740px)"
                  srcSet="/assets/stack/meet-the-stack-mobile.webp"
                />
                <img
                  className={styles.openingArt}
                  src="/assets/stack/meet-the-stack.webp"
                  width="1500"
                  height="1000"
                  alt=""
                  fetchPriority="high"
                />
              </picture>
            </div>
          </div>
          <a className={styles.exploreCue} href="#explore">
            Enter the stack <span aria-hidden="true">↓</span>
          </a>
        </section>
        <StackExplorer chapters={chapters} />
        {chapters.map((chapter) => (
          <section
            className={`${styles.scene} ${styles.chapter} ${chapter.id === "funding" ? styles.violet : ""}`}
            key={chapter.id}
            id={chapter.id}
            data-scene
            data-chapter-motion
            aria-labelledby={`${chapter.id}-heading`}
          >
            <div className={`flagship-frame ${styles.inner}`}>
              <div className={styles.copy}>
                <p className={styles.kicker}>
                  {chapter.number} <i /> {chapter.role}
                </p>
                <div className={styles.signature}>
                  {chapter.id === "funding" ? (
                    <img
                      className={styles.wordmark}
                      src={chapter.mark}
                      alt="Plebly"
                      width="120"
                      height="54"
                    />
                  ) : (
                    <>
                      <img src={chapter.mark} alt="" width="32" height="32" />
                      <span>{chapter.name}</span>
                    </>
                  )}
                </div>
                <h2 className={styles.display} id={`${chapter.id}-heading`}>
                  {chapter.title.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </h2>
                <p className={styles.deck}>{chapter.description}</p>
                <div className={styles.actions}>
                  <Action item={chapter.primary} primary />
                  <Action item={chapter.secondary} />
                </div>
                {chapter.id === "funding" && (
                  <a
                    className={styles.commons}
                    href="https://plebly.fund/?type=direct#projects"
                  >
                    Donate to Commons <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
              <div className={styles.figure} aria-hidden="true">
                <img
                  src={chapter.art}
                  width="1200"
                  height="800"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
            <div className={`flagship-frame ${styles.chapterFoot}`}>
              <span>{chapter.number} / 03</span>
              <a href={`#${chapter.next[0]}`}>
                {chapter.next[1]}{" "}
                <b aria-hidden="true">{chapter.id === "funding" ? "↑" : "↓"}</b>
              </a>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
