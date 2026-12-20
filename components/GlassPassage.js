import { useEffect, useRef } from "react";
import styles from "./FlagshipStack.module.css";

const IDS = ["stack", "node", "index", "funding"];
const SHOTS = ["stack", "archive", "funding"];
const OPTICAL_DPR = 3;
const MAX_SURFACE_EDGE = 3840;
const MAX_SURFACE_AREA = 3840 * 2160;

export default function GlassPassage({ textureSources }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      story = canvas.parentElement;
    if (!CSS.supports("clip-path", "inset(0)")) return;
    const sections = IDS.map((id) => story.querySelector("#" + id));
    const images = sections.map((section) =>
      section.querySelector("picture img"),
    );
    const header = document.querySelector("header");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const forced = matchMedia("(forced-colors: active)");
    const phone = matchMedia("(max-width: 740px)");
    let dead = false,
      raf = 0,
      seq = 0,
      active = -1,
      loading = -1,
      failed = -1,
      renderer = null,
      metrics = null,
      ease = null,
      previous = null;
    let warmed = null;
    let loadedPrecision = null,
      moduleRequest = null;
    const properties = ["cue", "title-offset", "intro", "label", "body"];
    const visible = () => document.visibilityState !== "hidden";
    const off = () =>
      reduce.matches || forced.matches || navigator.connection?.saveData;
    const schedule = () => {
      if (!raf && !dead && visible()) raf = requestAnimationFrame(paint);
    };
    const property = (name, n) =>
      story.style.setProperty("--passage-" + name, n);
    function clear() {
      if (!story.dataset.passageActive) return;
      canvas.style.visibility = "hidden";
      canvas.style.opacity = 0;
      delete story.dataset.passageActive;
      delete story.dataset.passageHandoff;
      delete previous[0].dataset.passageOutgoing;
      delete previous[1].dataset.passageIncoming;
      previous = null;
      for (const name of properties)
        story.style.removeProperty("--passage-" + name);
    }
    function dispose() {
      ++seq;
      renderer?.dispose();
      renderer = null;
      active = -1;
      loading = -1;
    }
    async function resolveImage(img, id, isMobile) {
      const hint = textureSources?.[id];
      const url =
        typeof hint === "string"
          ? hint
          : isMobile
            ? hint?.mobile
            : hint?.desktop;
      if (!url) return img;
      try {
        const hi = new Image();
        hi.decoding = "async";
        hi.src = url;
        // Fail quickly on a weak network; never hold a scene or swap to an
        // abruptly arriving texture midway through one continuous shot.
        let timer;
        try {
          await Promise.race([
            hi.decode(),
            new Promise((_, reject) => {
              timer = setTimeout(reject, 700);
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
        if (
          hi.naturalWidth >= img.naturalWidth &&
          Math.abs(
            hi.naturalWidth /
              hi.naturalHeight /
              (img.naturalWidth / img.naturalHeight) -
              1,
          ) < 0.001
        )
          return hi;
      } catch {
        /* Native, decoded artwork is always the fallback. */
      }
      return img;
    }
    async function texturePair(index, isMobile, original) {
      return Promise.all(
        original.map((img, i) => resolveImage(img, IDS[index + i], isMobile)),
      );
    }
    function warm(index) {
      if (
        !textureSources ||
        index < 0 ||
        index >= SHOTS.length ||
        warmed?.index === index
      )
        return;
      const entry = { index, images: null };
      warmed = entry;
      const pair = images.slice(index, index + 2);
      Promise.all(pair.map((img) => img.decode()))
        .then(() => texturePair(index, phone.matches, pair))
        .then((ready) => {
          if (warmed === entry) entry.images = ready;
        })
        .catch(() => {});
    }
    async function boot(index) {
      if (index === loading || index === failed || off()) return;
      dispose();
      clear();
      loading = index;
      const n = seq,
        isMobile = phone.matches;
      try {
        const [mod] = await Promise.all([
          moduleRequest ||
            (moduleRequest = import("../lib/glassPassage.mjs").catch((e) => {
              moduleRequest = null;
              throw e;
            })),
          images[index].decode(),
          images[index + 1].decode(),
        ]);
        if (dead || n !== seq || off()) return;
        const original = images.slice(index, index + 2);
        const prefetched = warmed?.index === index ? warmed.images : null;
        // Later shots never wait on a late high-res fetch while the user
        // scrolls. The stock pair is already decoded, and it is not
        // swapped midscreen. The opening may wait briefly before motion.
        const imagesForShot =
          prefetched ||
          (index === 0 ||
          Math.abs(window.scrollY - (metrics?.starts[index] || 0)) <= 2
            ? await texturePair(index, isMobile, original)
            : original);
        if (warmed?.index === index) warmed = null;
        if (dead || n !== seq || off()) return;
        renderer = mod.createPassage(
          canvas,
          ...imagesForShot,
          isMobile,
          SHOTS[index],
        );
        let renderedImages = imagesForShot;
        if (!renderer && imagesForShot.some((img, i) => img !== original[i])) {
          renderedImages = original;
          renderer = mod.createPassage(
            canvas,
            ...original,
            isMobile,
            SHOTS[index],
          );
        }
        if (!renderer) {
          failed = index;
          return;
        }
        loadedPrecision = renderedImages.map((img) => [
          img.naturalWidth,
          img.naturalHeight,
        ]);
        ease = mod.ease;
        active = index;
        canvas.dataset.glassPassage = "ready";
        measure();
      } catch {
        /* Layout / decoding failure leaves the static page intact. */
      } finally {
        if (n === seq) loading = -1;
      }
    }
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
    // DOM geometry is only read when layout changes, not at scroll frequency.
    function measure() {
      const y = window.scrollY,
        view = canvas.getBoundingClientRect();
      const bounds = sections.map((section) => {
        const r = section.getBoundingClientRect();
        return {
          top: r.top + y,
          bottom: r.bottom + y,
          offset: parseFloat(getComputedStyle(section).scrollMarginTop || "0"),
        };
      });
      const starts = bounds.map(({ top, offset }, i) =>
        Math.max(0, top - (i ? offset : header?.offsetHeight || 0)),
      );
      metrics = {
        bounds,
        starts,
        art:
          active < 0
            ? null
            : [
                fit(images[active], starts[active]),
                fit(images[active + 1], starts[active + 1]),
              ],
        w: view.width,
        h: view.height,
        dpr: Math.min(
          devicePixelRatio || 1,
          OPTICAL_DPR,
          MAX_SURFACE_EDGE / Math.max(view.width, view.height),
          Math.sqrt(MAX_SURFACE_AREA / (view.width * view.height)),
        ),
      };
      schedule();
    }
    function paint() {
      raf = 0;
      if (!metrics || failed === -2 || off() || !visible()) return;
      const { starts, bounds, w, h, dpr, art } = metrics;
      if (!w || !h) return;
      const y = window.scrollY;
      const wanted = SHOTS.findIndex((_, i) => y < starts[i + 1] - 1);
      // On opening, compile the first shot eagerly. Later shots replace
      // that texture pair only once approached; never hold six textures.
      const index = wanted;
      if (index < 0) {
        clear();
        if (active >= 0 || loading >= 0) dispose();
        return;
      }
      if (index !== active) {
        boot(index);
        return;
      }
      const distance = starts[index + 1] - starts[index];
      const p = (y - starts[index]) / distance;
      if (p < 0.28 && index > 0) warm(index - 1);
      if (!renderer || !art || !(p > 0.0001 && p < 0.9999)) {
        clear();
        return;
      }
      if (p > 0.6) warm(index + 1);
      const [starting, finish] = art;
      const r0 =
        index === 0
          ? starting
          : {
              ...starting,
              y: starting.y - (y - starts[index]) * (1 - ease(0.02, 0.17, p)),
            };
      const r1 = {
        ...finish,
        y: finish.y + (starts[index + 1] - y) * ease(0.65, 0.87, p),
      };
      const alpha = ease(0, 0.085, p) * (1 - ease(0.88, 0.975, p));
      if (renderer.draw(p, r0, r1, w, h, dpr) === false) {
        clear();
        return;
      }
      canvas.style.opacity = alpha.toFixed(4);
      canvas.style.visibility = "visible";
      canvas.style.clipPath =
        "inset(0 0 " +
        Math.max(0, h - (bounds[index + 1].bottom - y)) +
        "px 0)";
      if (!story.dataset.passageActive) {
        previous = [sections[index], sections[index + 1]];
        previous[0].dataset.passageOutgoing = "";
        previous[1].dataset.passageIncoming = "";
      }
      story.dataset.passageActive = SHOTS[index];
      if (index > 0 && p > 0.66) story.dataset.passageHandoff = "done";
      else delete story.dataset.passageHandoff;
      canvas.dataset.passageResolution = loadedPrecision
        .map((r) => r.join("x"))
        .join("/");
      property("cue", (1 - ease(0, 0.09, p)).toFixed(4));
      property(
        "title-offset",
        Math.min(y - starts[index], distance * 0.21) + "px",
      );
      property("intro", (1 - ease(0.08, 0.25, p)).toFixed(4));
      property("label", ease(0.69, 0.83, p).toFixed(4));
      property("body", ease(0.8, 0.95, p).toFixed(4));
    }
    function reset() {
      warmed = null;
      dispose();
      clear();
      failed = -1;
      measure();
    }
    function lost(e) {
      e.preventDefault();
      dispose();
      clear();
      delete canvas.dataset.glassPassage;
      failed = -2; // Stop until restored event; native sections remain visible.
    }
    function restore() {
      reset();
    }
    const layout =
      typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    [...sections, ...images].forEach((el) => layout?.observe(el));
    const change = () => reset();
    const scroll = () => {
      if (failed !== -2) schedule();
    };
    images[0].addEventListener("load", change);
    for (const q of [reduce, forced, phone])
      q.addEventListener("change", change);
    document.addEventListener("visibilitychange", scroll);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("pageshow", measure);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restore);
    measure();
    return () => {
      dead = true;
      dispose();
      clear();
      if (raf) cancelAnimationFrame(raf);
      layout?.disconnect();
      images[0].removeEventListener("load", change);
      for (const q of [reduce, forced, phone])
        q.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", scroll);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pageshow", measure);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restore);
    };
  }, [textureSources]);
  return (
    <canvas
      ref={ref}
      data-glass-passage=""
      aria-hidden="true"
      className={styles.passageCanvas}
    />
  );
}
