import Head from "next/head";
import Link from "next/link";
import { useEffect, useRef } from "react";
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
    mark: "/assets/stack/plebly-logo.jpeg",
    art: "/assets/stack/plebly-funding.webp",
    title: ["Fund open", "Bitcoin work."],
    description:
      "Discover public Bitcoin projects and bounties on Plebly, an independent funding platform.",
    primary: ["https://plebly.fund/#projects", "Explore projects"],
    secondary: ["https://plebly.fund/about", "How Plebly works"],
    next: ["stack", "Back to the stack"],
  },
];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function useStackMotion(root, canvas) {
  useEffect(() => {
    const story = root.current;
    const target = canvas.current;
    if (!story || !target) return undefined;
    const scenes = [...story.querySelectorAll("[data-scene]")];
    const steps = [...story.querySelectorAll("[data-rail-link]")];
    const layer = story.querySelector("[data-stack-layer]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(pointer: fine)");
    const mobile = matchMedia("(max-width: 740px)");
    const introArt = scenes[0].querySelector("img");
    const data = navigator.connection;
    let renderer = null,
      frame = 0,
      disposed = false,
      pending = false;
    let x = 0,
      y = 0,
      active = -1,
      inView = true;

    function queue() {
      if (!frame && !disposed && !document.hidden)
        frame = requestAnimationFrame(update);
    }

    function mount() {
      if (renderer || pending || motion.matches || data?.saveData || !inView)
        return;
      pending = true;
      import("../lib/flagshipStack")
        .then(({ mountStack }) => {
          if (!disposed && !motion.matches && inView)
            renderer = mountStack(target);
        })
        .catch(() => {})
        .finally(() => {
          pending = false;
          queue();
        });
    }

    function update() {
      frame = 0;
      if (!inView) return;
      const height = window.innerHeight;
      const aim = height * 0.48;
      const rects = scenes.map((s) => s.getBoundingClientRect());
      const mids = rects.map((r) => r.top + r.height * 0.48);
      if (mobile.matches && introArt) {
        const figure = introArt.parentElement.getBoundingClientRect();
        layer.style.setProperty(
          "--mobile-stage-top",
          figure.top - rects[0].top + "px",
        );
      }
      let p = 0;
      for (let i = 0; i < mids.length - 1; i++) {
        p += clamp((aim - mids[i]) / Math.max(1, mids[i + 1] - mids[i]));
      }
      const next = Math.round(p);
      if (next !== active) {
        active = next;
        story.dataset.active = String(active);
        steps.forEach((link, i) => {
          if (i === active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
      if (motion.matches) return;
      rects.forEach((r, i) => {
        scenes[i].style.setProperty(
          "--travel",
          (clamp((r.top + r.height / 2 - aim) / height, -1, 1) * -31).toFixed(
            1,
          ) + "px",
        );
      });
      layer.style.setProperty(
        "--scene-opacity",
        (p < 0.44
          ? 1 - p * 1.68
          : 0.08 + 0.37 * Math.pow(Math.sin(Math.PI * p), 4)
        ).toFixed(3),
      );
      if (mobile.matches && next !== 0) return;
      if (renderer?.render(p, x, y)) story.dataset.webgl = "on";
      else delete story.dataset.webgl;
    }

    function preference() {
      if (motion.matches) {
        renderer?.dispose();
        renderer = null;
        delete story.dataset.webgl;
        scenes.forEach((s) => s.style.removeProperty("--travel"));
        layer.style.removeProperty("--scene-opacity");
      } else mount();
      queue();
    }
    function pointer(event) {
      if (!fine.matches || event.pointerType === "touch" || motion.matches)
        return;
      x = clamp((event.clientX / innerWidth) * 2 - 1, -1, 1);
      y = clamp((event.clientY / innerHeight) * 2 - 1, -1, 1);
      queue();
    }
    function resetPointer() {
      x = 0;
      y = 0;
      queue();
    }
    function lost(event) {
      event.preventDefault();
      delete story.dataset.webgl;
    }
    function restored() {
      renderer?.dispose();
      renderer = null;
      mount();
    }

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.isIntersecting;
              if (inView) {
                mount();
                queue();
              }
            },
            { rootMargin: "64px" },
          )
        : null;
    observer?.observe(story);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    document.addEventListener("visibilitychange", queue);
    story.addEventListener("pointermove", pointer, { passive: true });
    story.addEventListener("pointerleave", resetPointer);
    target.addEventListener("webglcontextlost", lost);
    target.addEventListener("webglcontextrestored", restored);
    motion.addEventListener?.("change", preference);
    preference();
    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      renderer?.dispose();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      document.removeEventListener("visibilitychange", queue);
      story.removeEventListener("pointermove", pointer);
      story.removeEventListener("pointerleave", resetPointer);
      target.removeEventListener("webglcontextlost", lost);
      target.removeEventListener("webglcontextrestored", restored);
      motion.removeEventListener?.("change", preference);
    };
  }, [root, canvas]);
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
  const root = useRef(null);
  const canvas = useRef(null);
  useStackMotion(root, canvas);
  return (
    <>
      <Head>
        <meta name="theme-color" content="#0b0b0b" />
        <link
          rel="preload"
          href="/assets/stack/stack-fallback.svg"
          as="image"
        />
      </Head>
      <div className={styles.story} ref={root} data-active="0">
        <div className={styles.pin} aria-hidden="true">
          <div className={styles.stage} data-stack-layer>
            <canvas ref={canvas} className={styles.canvas} />
          </div>
        </div>
        <section
          className={`${styles.scene} ${styles.intro}`}
          id="stack"
          data-scene
          aria-labelledby="stack-heading"
        >
          <div className={`flagship-frame ${styles.inner}`}>
            <div className={styles.copy}>
              <p className={styles.kicker}>
                BTCDecoded <i /> Independent Bitcoin software
              </p>
              <h1 className={styles.display} id="stack-heading">
                <span>Bitcoin,</span>
                <span>layer by layer.</span>
              </h1>
              <p className={styles.deck}>
                Verify the chain. Search the public record. Fund the work that
                moves Bitcoin forward.
              </p>
              <a className={styles.primary} href="#node">
                Explore the stack <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className={styles.figure} aria-hidden="true">
              <img
                className={styles.fallback}
                src="/assets/stack/stack-fallback.svg"
                width="760"
                height="560"
                alt=""
                fetchPriority="high"
              />
            </div>
          </div>
          <nav
            className={`flagship-frame ${styles.overview}`}
            aria-label="Explore the three layers"
          >
            {chapters.map((chapter) => (
              <a href={`#${chapter.id}`} key={chapter.id}>
                <span>
                  {chapter.number} / {chapter.role}
                </span>
                <strong>{chapter.name}</strong>
                <b aria-hidden="true">↘</b>
              </a>
            ))}
          </nav>
        </section>
        <div className={styles.railWrap}>
          <nav className={styles.rail} aria-label="Chapter navigation">
            {[
              ["stack", "00", "Overview"],
              ...chapters.map((c) => [c.id, c.number, c.name]),
            ].map(([id, n, name], i) => (
              <a
                data-rail-link
                key={id}
                aria-current={i === 0 ? "location" : undefined}
                aria-label={name}
                href={`#${id}`}
              >
                {n}
              </a>
            ))}
          </nav>
        </div>
        {chapters.map((chapter) => (
          <section
            className={`${styles.scene} ${styles.chapter} ${chapter.id === "funding" ? styles.violet : ""}`}
            key={chapter.id}
            id={chapter.id}
            data-scene
            aria-labelledby={`${chapter.id}-heading`}
          >
            <div className={`flagship-frame ${styles.inner}`}>
              <div className={styles.copy}>
                <p className={styles.kicker}>
                  {chapter.number} <i /> {chapter.role}
                </p>
                <div className={styles.signature}>
                  <img src={chapter.mark} alt="" width="32" height="32" />
                  <span>{chapter.name}</span>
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
