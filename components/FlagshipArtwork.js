import { useEffect, useRef } from "react";
import css from "./FlagshipStack.module.css";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export default function FlagshipArtwork({
  src,
  mobileSrc,
  largeSrc,
  defer = false,
  opening = false,
  stillImage = false,
}) {
  const ref = useRef(null),
    canvas = useRef(null),
    image = useRef(null);
  useEffect(() => {
    const root = ref.current,
      surface = canvas.current,
      source = image.current;
    if (stillImage || !root || !surface || !source) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const small = matchMedia("(max-width: 740px)");
    const still = () => reduce.matches || (opening && small.matches);
    const scene = root.closest("section");
    let visible = false,
      disposed = false,
      observer,
      resize,
      renderer,
      frame = 0,
      failed = false;
    let attempt = 0,
      busy = false,
      currentSrc = "",
      drag = null;
    let mx = 0,
      my = 0,
      tx = 0,
      ty = 0;
    const schedule = () => {
      if (!frame && !disposed && visible && !document.hidden)
        frame = requestAnimationFrame(update);
    };
    function update() {
      frame = 0;
      if (!visible || disposed || still()) return;
      if (!renderer) {
        load();
        return;
      }
      if (currentSrc !== source.currentSrc) {
        reset();
        load();
        return;
      }
      const r = scene.getBoundingClientRect(),
        h = innerHeight;
      const progress = clamp((h - r.top) / (h + r.height));
      mx += (tx - mx) * 0.29;
      my += (ty - my) * 0.29;
      if (renderer.render(progress, mx, my) !== false)
        root.dataset.depth = "ready";
      else delete root.dataset.depth;
      if (Math.abs(mx - tx) + Math.abs(my - ty) > 0.012) schedule();
    }
    function reset() {
      attempt++;
      busy = false;
      renderer?.dispose();
      renderer = null;
      failed = false;
      delete root.dataset.depth;
    }
    async function load() {
      if (
        busy ||
        failed ||
        renderer ||
        !visible ||
        still() ||
        navigator.connection?.saveData ||
        disposed
      )
        return;
      const task = ++attempt;
      busy = true;
      try {
        await source.decode();
        const { mountArtwork } = await import("../lib/flagshipArtwork");
        if (disposed || task !== attempt || !visible || still()) return;
        renderer = mountArtwork(surface, source);
        currentSrc = source.currentSrc;
        failed = !renderer;
        if (renderer) schedule();
      } catch {
        if (task === attempt) failed = true;
      } finally {
        if (task === attempt) busy = false;
      }
    }
    const onMove = (e) => {
      if (!renderer || reduce.matches || (e.pointerType === "touch" && !drag))
        return;
      const r = root.getBoundingClientRect();
      if (drag && e.pointerId === drag.id) {
        tx = clamp((e.clientX - drag.x) / Math.max(70, r.width * 0.23), -1, 1);
        ty = clamp((e.clientY - drag.y) / Math.max(65, r.height * 0.24), -1, 1);
      } else {
        tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1) * 0.7;
        ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1) * 0.55;
      }
      schedule();
    };
    const down = (e) => {
      if (!renderer || !e.isPrimary || e.button > 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      root.setPointerCapture?.(e.pointerId);
    };
    const end = (e) => {
      if (drag && e.pointerId !== drag.id) return;
      drag = null;
      tx = 0;
      ty = 0;
      schedule();
    };
    const lost = (e) => {
      e.preventDefault();
      delete root.dataset.depth;
    };
    const restored = () => {
      reset();
      load();
    };
    const adapt = () => {
      if (still()) reset();
      else {
        load();
        schedule();
      }
    };
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        ([e]) => {
          visible = e.isIntersecting;
          if (visible) {
            load();
            schedule();
          }
        },
        { rootMargin: "90px" },
      );
      observer.observe(root);
    } else {
      visible = true;
      load();
    }
    if (typeof ResizeObserver === "function") {
      resize = new ResizeObserver(schedule);
      resize.observe(root);
    }
    const events = {
      pointerdown: down,
      pointermove: onMove,
      pointerup: end,
      pointercancel: end,
      lostpointercapture: end,
      pointerleave: end,
    };
    Object.entries(events).forEach(([name, fn]) =>
      root.addEventListener(name, fn, { passive: true }),
    );
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", schedule);
    surface.addEventListener("webglcontextlost", lost);
    surface.addEventListener("webglcontextrestored", restored);
    reduce.addEventListener?.("change", adapt);
    small.addEventListener?.("change", adapt);
    source.addEventListener("load", schedule);
    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      resize?.disconnect();
      reset();
      Object.entries(events).forEach(([name, fn]) =>
        root.removeEventListener(name, fn),
      );
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", schedule);
      surface.removeEventListener("webglcontextlost", lost);
      surface.removeEventListener("webglcontextrestored", restored);
      reduce.removeEventListener?.("change", adapt);
      small.removeEventListener?.("change", adapt);
      source.removeEventListener("load", schedule);
    };
  }, [opening, stillImage]);
  return (
    <div
      ref={ref}
      className={css.figure}
      aria-hidden="true"
      data-opening={opening || undefined}
    >
      <picture>
        {mobileSrc && <source media="(max-width: 740px)" srcSet={mobileSrc} />}
        {largeSrc && <source media="(min-width: 1800px)" srcSet={largeSrc} />}
        <img
          ref={image}
          className={opening ? css.openingArt : undefined}
          src={src}
          width={opening ? 1500 : 1200}
          height={opening ? 1000 : 800}
          alt=""
          loading={(opening || stillImage) && !defer ? "eager" : "lazy"}
          fetchPriority={opening ? "high" : "auto"}
          decoding="async"
        />
      </picture>
      {!stillImage && (
        <canvas className={css.artCanvas} ref={canvas} aria-hidden="true" />
      )}
    </div>
  );
}
