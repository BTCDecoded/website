import { useEffect, useRef } from "react";
import styles from "./FlagshipStack.module.css";

// One scrubbed shot between two ordinary, addressable sections. There is no
// scroll handler that cancels input, virtual scroll position or playback clock.
export default function GlassPassage() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      story = canvas.parentElement;
    const hero = story.querySelector("#stack"),
      node = story.querySelector("#node");
    const src = hero.querySelector("picture img"),
      dest = node.querySelector("picture img");
    const header = document.querySelector("header");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)"),
      phone = matchMedia("(max-width: 740px)");
    let dead = false,
      token = 0,
      raf = 0,
      renderer = null,
      ease = null,
      m = null;
    function clear() {
      canvas.style.visibility = "hidden";
      canvas.style.opacity = 0;
      delete story.dataset.passageActive;
      story.style.removeProperty("--passage-title-offset");
      story.style.removeProperty("--passage-intro");
      story.style.removeProperty("--passage-cue");
      story.style.removeProperty("--passage-label");
      story.style.removeProperty("--passage-body");
    }
    function reset() {
      ++token;
      renderer?.dispose();
      renderer = null;
      m = null;
      clear();
    }
    const visible = () => document.visibilityState !== "hidden";
    const schedule = () => {
      if (!raf && !dead && visible()) raf = requestAnimationFrame(paint);
    };
    // Read DOM geometry only on asset/viewport/layout changes, not every
    // scroll tick. Match native object-fit, object-position, and CSS scale.
    function measure() {
      if (!renderer) return;
      const y = window.scrollY,
        viewport = canvas.getBoundingClientRect();
      const start = Math.max(
        0,
        hero.getBoundingClientRect().top + y - (header?.offsetHeight || 0),
      );
      const end =
        node.getBoundingClientRect().top +
        y -
        parseFloat(getComputedStyle(node).scrollMarginTop || "0");
      function fit(img, at) {
        const b = img.getBoundingClientRect(),
          css = getComputedStyle(img);
        const factor = (css.objectFit === "contain" ? Math.min : Math.max)(
          b.width / img.naturalWidth,
          b.height / img.naturalHeight,
        );
        const [x, yPos] = css.objectPosition
          .split(" ")
          .map((n) => parseFloat(n) / 100);
        const w = img.naturalWidth * factor,
          h = img.naturalHeight * factor;
        return {
          x: b.x + (b.width - w) * x,
          y: b.y + window.scrollY - at + (b.height - h) * yPos,
          w,
          h,
        };
      }
      m = {
        start,
        end,
        r0: fit(src, start),
        r1: fit(dest, end),
        nodeBottom: node.getBoundingClientRect().bottom + y,
        w: viewport.width,
        h: viewport.height,
        dpr: Math.min(
          devicePixelRatio || 1,
          1.6,
          1700 / Math.max(viewport.width, viewport.height),
        ),
      };
      schedule();
    }
    function paint() {
      raf = 0;
      if (!renderer || !m || !visible()) return;
      const y = window.scrollY,
        p = (y - m.start) / (m.end - m.start);
      if (!(p > 0.0001 && p < 0.9999)) {
        if (story.dataset.passageActive) clear();
        return;
      }
      const r1 = { ...m.r1, y: m.r1.y + (m.end - y) * ease(0.65, 0.87, p) };
      const alpha = ease(0, 0.085, p) * (1 - ease(0.88, 0.975, p));
      renderer.draw(p, m.r0, r1, m.w, m.h, m.dpr);
      canvas.style.opacity = alpha.toFixed(4);
      canvas.style.visibility = "visible";
      canvas.style.clipPath =
        "inset(0 0 " + Math.max(0, m.h - (m.nodeBottom - y)) + "px 0)";
      story.dataset.passageActive = "true";
      story.style.setProperty(
        "--passage-cue",
        (1 - ease(0, 0.09, p)).toFixed(4),
      );
      story.style.setProperty(
        "--passage-title-offset",
        Math.min(y - m.start, (m.end - m.start) * 0.21) + "px",
      );
      story.style.setProperty(
        "--passage-intro",
        (1 - ease(0.08, 0.25, p)).toFixed(4),
      );
      story.style.setProperty(
        "--passage-label",
        ease(0.69, 0.83, p).toFixed(4),
      );
      story.style.setProperty("--passage-body", ease(0.8, 0.95, p).toFixed(4));
    }
    async function boot() {
      reset();
      const n = token;
      if (
        reduce.matches ||
        navigator.connection?.saveData ||
        matchMedia("(forced-colors: active)").matches
      )
        return;
      try {
        const [mod] = await Promise.all([
          import("../lib/glassPassage.mjs"),
          src.decode(),
          dest.decode(),
        ]);
        if (dead || n !== token) return;
        renderer = mod.createPassage(canvas, src, dest, phone.matches);
        ease = mod.ease;
        if (renderer) {
          canvas.dataset.glassPassage = "ready";
          measure();
        }
      } catch {
        /* The native chapter sections are the fallback. */
      }
    }
    function lost(e) {
      e.preventDefault();
      reset();
      delete canvas.dataset.glassPassage;
      clear();
    }
    const layout =
      typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    [src, dest, hero, node].forEach((el) => layout?.observe(el));
    src.addEventListener("load", boot);
    dest.addEventListener("load", boot);
    reduce.addEventListener("change", boot);
    phone.addEventListener("change", boot);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("pageshow", measure);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", boot);
    boot();
    return () => {
      dead = true;
      reset();
      if (raf) cancelAnimationFrame(raf);
      layout?.disconnect();
      src.removeEventListener("load", boot);
      dest.removeEventListener("load", boot);
      reduce.removeEventListener("change", boot);
      phone.removeEventListener("change", boot);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pageshow", measure);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", boot);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      data-glass-passage=""
      aria-hidden="true"
      className={styles.passageCanvas}
    />
  );
}
