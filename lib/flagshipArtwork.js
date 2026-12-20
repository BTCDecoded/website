const VERTEX = `
attribute vec2 a_position;
uniform vec2 u_view;
uniform vec2 u_range;
uniform vec2 u_center;
uniform float u_progress;
varying mediump vec2 v_uv;
void main() {
  vec2 p = a_position;
  vec2 margin = 1.0 - p * p;
  float glass = margin.x * margin.y;
  float relief = 0.32 + 0.68 * glass;
  vec2 lean = vec2(u_view.x, -u_view.y);
  vec2 q = p + margin * lean * relief * (0.072 + 0.028 * u_progress);
  q += glass * vec2(p.y * lean.x, p.x * lean.y) * 0.035;
  v_uv = u_center + p * u_range * 0.5;
  gl_Position = vec4(q, 0.0, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D u_image;
varying mediump vec2 v_uv;
void main() {
  gl_FragColor = texture2D(u_image, v_uv);
}`;

const finite = (value) => (Number.isFinite(value) ? value : 0);
const clamp = (value, min, max) => Math.max(min, Math.min(max, finite(value)));

// The original approved artwork is the only texture. No color processing.
export function mountArtwork(canvas, image) {
  const iw = image?.naturalWidth,
    ih = image?.naturalHeight;
  if (!iw || !ih) return null;
  let gl;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
  } catch {
    return null;
  }
  if (!gl) return null;
  let program,
    vertex,
    fragment,
    buffer,
    texture,
    disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (texture) gl.deleteTexture(texture);
    if (buffer) gl.deleteBuffer(buffer);
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (program) gl.deleteProgram(program);
  };
  function shader(kind, source) {
    const object = gl.createShader(kind);
    if (!object) return null;
    gl.shaderSource(object, source);
    gl.compileShader(object);
    if (gl.getShaderParameter(object, gl.COMPILE_STATUS)) return object;
    gl.deleteShader(object);
    return null;
  }
  let size, view, range, center, push;
  const mobile = matchMedia("(max-width: 740px)");
  try {
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (iw > max || ih > max) return null;
    vertex = shader(gl.VERTEX_SHADER, VERTEX);
    fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    program = gl.createProgram();
    if (!vertex || !fragment || !program) throw new Error("Unavailable shader");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error("Unavailable program");
    gl.deleteShader(vertex);
    vertex = null;
    gl.deleteShader(fragment);
    fragment = null;
    gl.useProgram(program);
    const count = 20,
      points = [],
      coord = (i) => (i * 2) / count - 1;
    for (let j = 0; j < count; j++)
      for (let i = 0; i < count; i++) {
        const x = coord(i),
          X = coord(i + 1),
          y = coord(j),
          Y = coord(j + 1);
        points.push(x, y, X, y, x, Y, x, Y, X, y, X, Y);
      }
    size = points.length / 2;
    buffer = gl.createBuffer();
    texture = gl.createTexture();
    if (!buffer || !texture) throw new Error("Unavailable artwork resources");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    const attrib = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(attrib);
    gl.vertexAttribPointer(attrib, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (gl.getError() !== gl.NO_ERROR)
      throw new Error("Unavailable artwork texture");
    gl.uniform1i(gl.getUniformLocation(program, "u_image"), 0);
    view = gl.getUniformLocation(program, "u_view");
    range = gl.getUniformLocation(program, "u_range");
    center = gl.getUniformLocation(program, "u_center");
    push = gl.getUniformLocation(program, "u_progress");
  } catch {
    dispose();
    return null;
  }

  function render(progress = 0, yaw = 0, pitch = 0) {
    if (disposed || gl.isContextLost()) return false;
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    if (cw < 2 || ch < 2) return false;
    const ratio = Math.min(
      globalThis.devicePixelRatio || 1,
      1.65,
      1600 / Math.max(cw, ch),
      Math.sqrt(1600000 / (cw * ch)),
    );
    const w = Math.max(2, Math.round(cw * ratio)),
      h = Math.max(2, Math.round(ch * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const p = clamp(progress, 0, 1),
      x = clamp(yaw, -1, 1),
      y = clamp(pitch, -1, 1);
    const cover = Math.max(cw / iw, ch / ih);
    const baseW = Math.min(1, cw / (iw * cover)),
      baseH = Math.min(1, ch / (ih * cover));
    const zoom = 1.005 + 0.092 * p + 0.018 * Math.max(Math.abs(x), Math.abs(y));
    const u = baseW / zoom,
      v = baseH / zoom;
    const focalX = mobile.matches ? 0.58 : 0.61;
    const cx = clamp(
      baseW / 2 + (1 - baseW) * focalX + x * 0.028,
      u / 2,
      1 - u / 2,
    );
    const cy = clamp(0.5 - y * 0.024, v / 2, 1 - v / 2);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(view, x, y);
    gl.uniform2f(range, u, v);
    gl.uniform2f(center, cx, cy);
    gl.uniform1f(push, p);
    gl.drawArrays(gl.TRIANGLES, 0, size);
    return !gl.isContextLost();
  }
  return { render, dispose };
}
