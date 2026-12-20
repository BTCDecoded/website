// Registered landmarks in the original photographs. A/B/C/D are the four top
// corners, E is below D, F below A, G below C. No new artwork is generated.
const DESKTOP = [
  [0.339, 0.212],
  [0.627, 0.109],
  [0.915, 0.202],
  [0.627, 0.308],
  [0.627, 0.439],
  [0.339, 0.344],
  [0.915, 0.333],
];
const PHONE = [
  [0.116, 0.212],
  [0.535, 0.109],
  [0.94, 0.202],
  [0.535, 0.308],
  [0.535, 0.439],
  [0.116, 0.344],
  [0.94, 0.333],
];
const WALL = [
  [0.335, 0.303],
  [0.882, 0.073],
  [0.882, 0.735],
  [0.335, 0.782],
];
const RECT = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const sat = (x) => Math.max(0, Math.min(1, x));
export function ease(a, b, t) {
  const n = sat((t - a) / (b - a));
  return n * n * (3 - 2 * n);
}
const xy = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const map = (r, p) => [r.x + p[0] * r.w, r.y + p[1] * r.h];
const corners = (r) => RECT.map((p) => map(r, p));

// Project a texture quad without the diagonal discontinuity produced by
// affine interpolation of its two triangles. w are homogeneous coordinates.
function quadWeights(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const a = x1 - x2,
    b = x3 - x2,
    c = y1 - y2,
    d = y3 - y2;
  const dx = x0 - x1 + x2 - x3,
    dy = y0 - y1 + y2 - y3,
    det = a * d - b * c;
  if (Math.abs(det) < 1e-8) return [1, 1, 1, 1];
  const g = (dx * d - b * dy) / det,
    h = (a * dy - dx * c) / det;
  return [1, 1 + g, 1 + g + h, 1 + h];
}
const vertex = `
 attribute vec3 a_pos;
 attribute vec2 a_uv;
 varying vec2 uv;
 void main(){ gl_Position=vec4(a_pos.xy*a_pos.z,0.,a_pos.z); uv=a_uv; }
`;
const fragment = `
 precision mediump float;
 varying vec2 uv; uniform sampler2D u_tex;
 uniform float u_pass; uniform float u_reveal;
 void main(){
   vec4 c=texture2D(u_tex, uv);
   // The outside plate has already been registered. Replace its surface from
   // the bevel inward, not by cross-fading a second rectangle over the frame.
   float a=1.;
   if(u_pass>.5) a=smoothstep(-.045,.045,u_reveal-(uv.x-.335)/.547);
   gl_FragColor=vec4(c.rgb,c.a*a);
 }
`;
export function createPassage(canvas, opening, blvm, phone) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    // A stopped scroll frame can stay on screen for minutes in Safari.
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const programs = [],
    shaders = [],
    buffers = [],
    textures = [];
  const dispose = () => {
    textures.forEach((t) => gl.deleteTexture(t));
    buffers.forEach((b) => gl.deleteBuffer(b));
    programs.forEach((p) => gl.deleteProgram(p));
    shaders.forEach((s) => gl.deleteShader(s));
  };
  try {
    const shader = (type, src) => {
      const s = gl.createShader(type);
      shaders.push(s);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error("shader");
      return s;
    };
    const prog = gl.createProgram();
    programs.push(prog);
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error("link");
    gl.useProgram(prog);
    const tex = (img) => {
      const t = gl.createTexture();
      textures.push(t);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      return t;
    };
    const L = phone ? PHONE : DESKTOP,
      base = document.createElement("canvas");
    base.width = opening.naturalWidth;
    base.height = opening.naturalHeight;
    const ctx = base.getContext("2d");
    ctx.drawImage(opening, 0, 0);
    // Remove only the top plate from the backing plate. Three contiguous
    // photographed faces are drawn back over this hole in the opening pose.
    ctx.fillStyle = "#000";
    ctx.beginPath();
    [0, 1, 2, 6, 4, 5].forEach((i, j) =>
      ctx[j ? "lineTo" : "moveTo"](L[i][0] * base.width, L[i][1] * base.height),
    );
    ctx.closePath();
    ctx.fill();
    const backing = tex(base),
      start = tex(opening),
      finish = tex(blvm);
    base.width = base.height = 1;
    if (gl.getError() !== gl.NO_ERROR) throw Error("texture");
    const buf = gl.createBuffer();
    buffers.push(buf);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const pos = gl.getAttribLocation(prog, "a_pos"),
      uv = gl.getAttribLocation(prog, "a_uv");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 20, 12);
    const pass = gl.getUniformLocation(prog, "u_pass"),
      reveal = gl.getUniformLocation(prog, "u_reveal");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const data = new Float32Array(30);
    function draw(p, r0, r1, w, h, dpr) {
      const W = Math.max(1, Math.round(w * dpr)),
        H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
      gl.clearColor(0.031, 0.031, 0.027, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const quad = (t, src, dst, face = false) => {
        const a = quadWeights(src),
          b = quadWeights(dst);
        for (let j = 0; j < 6; j++) {
          const i = [0, 1, 2, 0, 2, 3][j],
            k = j * 5;
          data[k] = (2 * dst[i][0]) / w - 1;
          data[k + 1] = 1 - (2 * dst[i][1]) / h;
          data[k + 2] = Math.max(0.001, b[i] / a[i]);
          data[k + 3] = src[i][0];
          data[k + 4] = src[i][1];
        }
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1f(pass, face ? 1 : 0);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      // Peak magnification is set by the viewport, never by an arbitrary
      // time-based zoom: the near face must actually occlude both axes.
      const scale = Math.max(w / (0.46 * r1.w), h / (0.41 * r1.h)) * 1.05;
      const macro = { w: r1.w * scale, h: r1.h * scale };
      macro.x = w * (0.51 + (0.55 - p) * 0.24) - macro.w * 0.615;
      macro.y = h * 0.5 - macro.h * 0.505;
      if (p >= 0.55) {
        const t = ease(0.55, 0.88, p);
        const z = Math.exp(Math.log(scale) * (1 - t)); // constant-perceived-scale dolly
        const anchor = xy(
          map(macro, [0.615, 0.505]),
          map(r1, [0.615, 0.505]),
          t,
        );
        const rect = { w: r1.w * z, h: r1.h * z };
        rect.x = anchor[0] - rect.w * 0.615;
        rect.y = anchor[1] - rect.h * 0.505;
        quad(finish, RECT, corners(rect));
        return;
      }
      const t = ease(0, 0.55, p),
        drive = Math.pow(t, 1.95);
      const outset = L.map((v) => map(r0, v)),
        end = WALL.map((v) => map(macro, v));
      const left = [-w * 0.6, -h * 0.13];
      const offset = (a) => [a[0] + left[0], a[1] + left[1]];
      const target = [
        offset(end[0]),
        offset(end[1]),
        end[1],
        end[0],
        end[3],
        offset(end[3]),
        end[2],
      ];
      const v = outset.map((a, i) => xy(a, target[i], drive));
      // The backing plates track the same camera, a little farther away.
      // Anchor them just below the front bevel, not in their original frame.
      const z =
        1 + 0.76 * ((v[2][0] - v[3][0]) / (outset[2][0] - outset[3][0]) - 1);
      const behind = {
        x: v[4][0] - r0.w * z * L[4][0],
        y: v[4][1] - r0.h * z * L[4][1],
        w: r0.w * z,
        h: r0.h * z,
      };
      quad(backing, RECT, corners(behind));
      [
        [0, 1, 2, 3],
        [0, 3, 4, 5],
        [3, 2, 6, 4],
      ].forEach((idx) =>
        quad(
          start,
          idx.map((i) => L[i]),
          idx.map((i) => v[i]),
        ),
      );
      gl.uniform1f(reveal, -0.08 + 1.16 * ease(0.23, 0.47, p));
      quad(finish, WALL, [v[3], v[2], v[6], v[4]], true);
    }
    return { draw, dispose };
  } catch (e) {
    dispose();
    return null;
  }
}
