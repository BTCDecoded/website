// The coordinates refer to the actual existing artwork, rather than a
// screen-space graphic. Endpoints are [left, right] on the chosen edge.
const SHOTS = {
  // The rising cap of the node's glass wall lines up with the sloping
  // right edge of the archive's central folio; retain the amber glints.
  archive: {
    from: [
      [0.448, 0.253],
      [0.88, 0.073],
    ],
    to: [
      [0.765, 0.624],
      [0.957, 0.536],
    ],
    grip: [0.58, 0.42],
    lean: -0.18,
    zoomPhone: 0.76,
    zoomWide: 0.9,
    cut: 0.49,
    aperture: 0.12,
    kind: 2,
  },
  // The lowest archive folio's diagonal rim becomes the diagonal arm
  // meeting Plebly's bright nexus. The violet read starts at that junction.
  funding: {
    from: [
      [0.783, 0.838],
      [0.984, 0.728],
    ],
    to: [
      [0.542, 0.535],
      [0.704, 0.298],
    ],
    grip: [0.52, 0.57],
    lean: -0.27,
    zoomPhone: 0.8,
    zoomWide: 0.91,
    cut: 0.51,
    aperture: 0.078,
    kind: 3,
  },
};

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, p) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const project = (r, u) => [r.x + r.w * u[0], r.y + r.h * u[1]];
const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const point = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function plate(rect, source, lock, phase) {
  const [a, b] = source.map((u) => project(rect, u));
  const [x, y] = lock;
  const center = a;
  const anchor = point(center, x, phase);
  const zoom = Math.pow(length(x, y) / length(a, b), phase);
  const turn = (angle(x, y) - angle(a, b)) * phase;
  const c = Math.cos(turn) * zoom,
    s = Math.sin(turn) * zoom;
  return CORNERS.map((uv) => {
    const [px, py] = project(rect, uv);
    const dx = px - center[0],
      dy = py - center[1];
    return [anchor[0] + c * dx - s * dy, anchor[1] + s * dx + c * dy];
  });
}

export function chapterFrame(shot, p, r0, r1, w, h) {
  const row = SHOTS[shot];
  const mobile = w < 741;
  const wide = Math.max(w * 0.72, h * (mobile ? row.zoomPhone : row.zoomWide));
  const travel =
    shot === "archive"
      ? [
          w * (row.grip[0] - 0.25 * (p - row.cut)),
          h * (row.grip[1] + 0.19 * (p - row.cut)),
        ]
      : [
          w * (row.grip[0] + 0.28 * (p - row.cut)),
          h * (row.grip[1] - 0.22 * (p - row.cut)),
        ];
  const tilt = row.lean + (shot === "funding" ? -0.34 : -0.15);
  const line = [
    travel,
    [travel[0] + Math.cos(tilt) * wide, travel[1] + Math.sin(tilt) * wide],
  ];
  // Both plates must share the same two projected landmarks for the
  // entire wipe, not pass through alignment as one is already sliding away.
  const begin = row.cut - row.aperture;
  const end = row.cut + row.aperture;
  const inT = smooth(0.04, begin, p);
  const outT = 1 - smooth(end, 0.875, p);
  const progress = smooth(begin, end, p);
  const skew = Math.tan(tilt);
  const px = travel[0] / w,
    py = travel[1] / h;
  const slope = (skew * w) / h;
  const metric = ([x, y]) => {
    const dx = x - px,
      dy = y - py;
    return row.kind === 2
      ? dy - slope * dx - 0.1 * dx * dx
      : Math.abs(dy - slope * dx) * 0.68 + Math.abs(dx) * 0.4;
  };
  const values = CORNERS.map(metric);
  const vertex = px - slope / 0.2;
  if (row.kind === 2 && vertex > 0 && vertex < 1)
    values.push(metric([vertex, 1]));
  const feather = row.kind === 2 ? 0.045 : 0.055;
  const threshold = mix(
    (row.kind === 2 ? Math.min(...values) : 0) - feather,
    Math.max(...values) + feather,
    progress,
  );
  return {
    source: plate(r0, row.from, line, inT),
    destination: plate(r1, row.to, line, outT),
    // Reveal from the aligned line. The archive's opening spreads along
    // the folio; Plebly fans outward from its distinct three-way junction.
    mask: {
      kind: row.kind,
      edge: travel,
      skew,
      progress,
      threshold,
      sourceOpacity: 1 - smooth(0.78, 1, progress),
    },
  };
}
