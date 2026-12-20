import { useEffect, useRef, useState } from "react";
import style from "./StackExplorer.module.css";

const empty = { yaw: 0, pitch: 0, zoom: 1, explode: 0 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overview = {
  id: "stack",
  number: "00",
  name: "The stack",
  role: "Overview",
  art: "/assets/stack/meet-the-stack.webp",
  description:
    "Three parts of one story. Pick a layer or drag the model to look closer.",
};

export default function StackExplorer({ chapters }) {
  const runway = useRef(null);
  const board = useRef(null);
  const surface = useRef(null);
  const control = useRef(null);
  const choices = [overview, ...chapters];
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const selection = choices[active];

  useEffect(() => {
    const canvas = surface.current;
    const stage = board.current;
    const track = runway.current;
    if (!stage || !canvas || !track) return undefined;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer,
      observer,
      resize,
      i = 0,
      alive = true,
      frame = 0;
    let lockedAt = null,
      goal = 0,
      progress = 0,
      manual = false,
      failed = false;
    let visible = true,
      loading = false,
      drag = null,
      shown = false;
    let camera = { ...empty },
      destination = { ...empty };
    let last = 0;

    const schedule = () => {
      if (!frame && alive && visible && !document.hidden)
        frame = requestAnimationFrame(draw);
    };
    function draw(timestamp) {
      frame = 0;
      if (!visible) return;
      const factor = reduce.matches
        ? 1
        : 1 -
          Math.exp(
            -Math.max(8, Math.min(40, timestamp - (last || timestamp - 16))) /
              66,
          );
      last = timestamp;
      progress += (goal - progress) * factor;
      for (const k of Object.keys(camera))
        camera[k] += (destination[k] - camera[k]) * factor;
      if (renderer) {
        const ok = renderer.render(progress, 0, 0, camera);
        if (ok !== shown) {
          shown = ok;
          setReady(ok);
        }
      }
      if (
        Math.abs(progress - goal) > 0.005 ||
        Object.keys(camera).some(
          (k) => Math.abs(camera[k] - destination[k]) > 0.0015,
        )
      )
        schedule();
      else last = 0;
    }
    function mount() {
      if (
        !visible ||
        renderer ||
        loading ||
        failed ||
        (!manual && (reduce.matches || navigator.connection?.saveData))
      )
        return;
      loading = true;
      import("../lib/flagshipStack")
        .then(({ mountStack }) => {
          if (!alive || (!manual && reduce.matches)) return;
          renderer = mountStack(canvas);
          failed = !renderer;
        })
        .catch(() => {
          failed = true;
        })
        .finally(() => {
          loading = false;
          schedule();
        });
    }
    function select(n, intentional = true) {
      if (intentional) {
        manual = true;
        lockedAt = scrollY;
        mount();
      }
      i = clamp(Math.round(n), 0, 3);
      setActive(i);
      goal = i;
      schedule();
    }
    function scrollScene() {
      if (!visible || reduce.matches) return;
      if (lockedAt !== null) {
        if (Math.abs(scrollY - lockedAt) <= 62) return;
        lockedAt = null;
      }
      const r = track.getBoundingClientRect();
      const top = Number.parseFloat(getComputedStyle(stage).top) || 0;
      const distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
      const next = clamp((top - r.top) / distance, 0, 1) * 3;
      const selectionIndex = Math.round(next);
      if (selectionIndex !== i) {
        i = selectionIndex;
        setActive(i);
      }
      goal = next;
      schedule();
    }
    function tweak(key, v) {
      manual = true;
      mount();
      if (key === "zoom") {
        destination.zoom = clamp(destination.zoom + v, 0.75, 1.3);
        setZoom(destination.zoom);
      } else {
        destination[key] = clamp(destination[key] + v, -1.4, 1.4);
      }
      schedule();
    }
    function explode() {
      manual = true;
      mount();
      destination.explode = destination.explode ? 0 : 1;
      setExploded(Boolean(destination.explode));
      schedule();
    }
    function reset() {
      destination = { ...empty };
      setZoom(1);
      setExploded(false);
      select(0);
    }
    function down(e) {
      if (!renderer || !shown || !e.isPrimary || e.button > 0) return;
      manual = true;
      lockedAt = scrollY;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        x0: e.clientX,
        y0: e.clientY,
        moved: false,
      };
      canvas.setPointerCapture?.(e.pointerId);
      canvas.dataset.drag = "true";
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 5)
        drag.moved = true;
      if (drag.moved) {
        destination.yaw = clamp(destination.yaw + dx * 0.007, -1.48, 1.48);
        destination.pitch = clamp(destination.pitch + dy * 0.005, -0.54, 0.65);
        schedule();
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const r = canvas.getBoundingClientRect();
      if (!drag.moved && e.type === "pointerup") {
        const hit = renderer?.hitTest?.(e.clientX - r.left, e.clientY - r.top);
        if (hit) select(hit);
      }
      drag = null;
      delete canvas.dataset.drag;
    }
    function lost(e) {
      e.preventDefault();
      shown = false;
      setReady(false);
    }
    function restore() {
      renderer?.dispose();
      renderer = null;
      failed = false;
      mount();
    }
    function motionChange() {
      if (!reduce.matches) {
        mount();
        scrollScene();
      }
      if (reduce.matches && !manual) {
        renderer?.dispose();
        renderer = null;
        shown = false;
        setReady(false);
        select(0, false);
      }
      schedule();
    }
    function keys(e) {
      const keys = {
        ArrowLeft: ["yaw", -0.22],
        ArrowRight: ["yaw", 0.22],
        ArrowUp: ["pitch", -0.13],
        ArrowDown: ["pitch", 0.13],
        "+": ["zoom", 0.1],
        "-": ["zoom", -0.1],
      };
      if (!shown) return;
      if (e.key === "Home") {
        e.preventDefault();
        reset();
        return;
      }
      if (Object.prototype.hasOwnProperty.call(keys, e.key)) {
        e.preventDefault();
        tweak(...keys[e.key]);
      }
    }
    control.current = { select, tweak, explode, reset };
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) {
            mount();
            scrollScene();
            schedule();
          }
        },
        { rootMargin: "70px" },
      );
      observer.observe(track);
    } else mount();
    if (typeof ResizeObserver === "function") {
      resize = new ResizeObserver(() => {
        scrollScene();
        schedule();
      });
      resize.observe(canvas);
    }
    const handlers = {
      pointerdown: down,
      pointermove: move,
      pointerup: end,
      pointercancel: end,
      lostpointercapture: end,
      webglcontextlost: lost,
      webglcontextrestored: restore,
      keydown: keys,
    };
    Object.entries(handlers).forEach(([name, fn]) =>
      canvas.addEventListener(name, fn),
    );
    window.addEventListener("scroll", scrollScene, { passive: true });
    window.addEventListener("resize", scrollScene);
    document.addEventListener("visibilitychange", schedule);
    reduce.addEventListener?.("change", motionChange);
    return () => {
      alive = false;
      control.current = null;
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      resize?.disconnect();
      renderer?.dispose();
      Object.entries(handlers).forEach(([name, fn]) =>
        canvas.removeEventListener(name, fn),
      );
      window.removeEventListener("scroll", scrollScene);
      window.removeEventListener("resize", scrollScene);
      document.removeEventListener("visibilitychange", schedule);
      reduce.removeEventListener?.("change", motionChange);
    };
  }, []);

  return (
    <section
      ref={runway}
      id="explore"
      className={style.runway}
      aria-labelledby="explorer-title"
      data-explorer
    >
      <div
        ref={board}
        className={style.board}
        data-layer={active}
        data-renderer={ready ? "webgl" : "still"}
      >
        <div className={style.top}>
          <h2 id="explorer-title">Stack explorer</h2>
          <span className={style.mode}>
            {ready ? "Interactive 3D" : "Layer view"} <i aria-hidden="true" />
          </span>
        </div>
        <div className={style.grid}>
          <div className={style.visual}>
            {choices.map((item, n) => (
              <img
                key={item.id}
                data-visible={active === n}
                src={item.art}
                loading="lazy"
                alt=""
                width="1500"
                height="1000"
              />
            ))}
            <canvas
              ref={surface}
              tabIndex={ready ? 0 : -1}
              aria-hidden={!ready}
              aria-label="3D Bitcoin software stack. Arrow keys rotate. Plus or minus zoom. Home resets."
            />
            <span className={style.guide}>
              {ready
                ? "Drag to rotate · tap a layer"
                : "Select a layer to explore"}
            </span>
          </div>
          <div className={style.details}>
            <span className={style.index}>
              {selection.number} / {selection.role}
            </span>
            <h3>{selection.name}</h3>
            <p>{selection.description}</p>
            {active > 0 && (
              <a href={`#${selection.id}`}>
                Open chapter <span aria-hidden="true">↘</span>
              </a>
            )}
          </div>
        </div>
        <div className={style.dock}>
          <div
            className={style.layers}
            aria-label="Focus a stack layer"
            role="group"
          >
            {choices.map((item, n) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={n === active}
                onClick={() => control.current?.select(n)}
              >
                <span>{item.number}</span> {n ? item.name : "Stack"}
              </button>
            ))}
          </div>
          {ready && (
            <div
              className={style.tools}
              role="group"
              aria-label="3D model controls"
            >
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= 0.751}
                onClick={() => control.current?.tweak("zoom", -0.12)}
              >
                −
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= 1.299}
                onClick={() => control.current?.tweak("zoom", 0.12)}
              >
                +
              </button>
              <button
                type="button"
                aria-pressed={exploded}
                onClick={() => control.current?.explode()}
              >
                {exploded ? "Assemble" : "Separate"}
              </button>
              <button
                type="button"
                aria-label="Reset 3D view"
                onClick={() => control.current?.reset()}
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </div>
      <a className={style.continue} href="#node">
        Continue to BLVM <span aria-hidden="true">↓</span>
      </a>
    </section>
  );
}
