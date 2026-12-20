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
  const center = point(a, b, 0.63);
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
  const inT = smooth(0.04, row.cut + 0.18, p);
  const outT = 1 - smooth(row.cut - 0.17, 0.875, p);
  return {
    source: plate(r0, row.from, line, inT),
    destination: plate(r1, row.to, line, outT),
    // Reveal from the aligned line. The archive's opening spreads along
    // the folio; Plebly fans outward from its distinct three-way junction.
    mask: {
      kind: row.kind,
      edge: travel,
      skew: Math.tan(tilt),
      progress: smooth(row.cut - row.aperture, row.cut + row.aperture, p),
    },
  };
}
