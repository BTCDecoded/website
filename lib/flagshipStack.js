// Decorative native WebGL 1. Rendering is driven by the caller's scroll frame.
export function mountStack(canvas) {
  let gl;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      depth: true,
      powerPreference: "low-power",
    });
  } catch {
    return null;
  }
  if (!gl) return null;
  const vs = `attribute vec4 a_vertex;
  uniform vec4 u_camera;
  uniform vec2 u_scale;
  uniform vec3 u_move;
  varying vec3 v_local;
  varying float v_face;
  void main(){
    v_local=a_vertex.xyz; v_face=a_vertex.w;
    vec3 p=a_vertex.xyz+u_move;
    float x=u_camera.x*p.x+u_camera.y*p.z;
    float z=u_camera.x*p.z-u_camera.y*p.x;
    float y=u_camera.z*p.y-u_camera.w*z;
    float d=u_camera.w*p.y+u_camera.z*z;
    gl_Position=vec4(x*u_scale.x,y*u_scale.y,-d*.25,1.);
  }`;
  const fs = `precision mediump float;
  uniform vec3 u_tint;
  uniform float u_focus;
  uniform float u_layer;
  varying vec3 v_local;
  varying float v_face;
  void main(){
    vec2 p=v_local.xz;
    float warm=.24+.76*u_focus;
    float r=min(1.31-abs(p.x),1.02-abs(p.y));
    float edge=1.-smoothstep(.005,.070,r);
    float beam=exp(-4.*abs(p.x+.66*p.y+.16));
    float wave=.16*sin(2.65*p.x+u_layer*.75)+.10*cos(5.05*p.x+u_layer);
    vec2 field=vec2(p.x,p.y-wave);
    float nextWave=.14*sin(3.55*p.x+1.7);
    float bands=exp(-11.*abs(field.y*.90))*.68+exp(-16.*abs(field.y-.20-nextWave))*.34;
    vec2 cell=fract(field*25.)-.5;
    float dots=1.-smoothstep(.09,.26,length(cell));
    float gate=smoothstep(.025,.23,r);
    vec3 c=vec3(.030,.027,.028)+u_tint*(.018+.034*beam+.054*edge*warm);
    float alpha=.79+.16*u_focus;
    if(v_face>.5){
      float fiber=.4+.6*beam;
      c=vec3(.025,.022,.024)+u_tint*(.17+.54*warm)*fiber;
      if(v_face>1.5){ c+=u_tint*(.20+.54*warm)*(.38+.62*beam); }
      if(v_face>2.5){ c=vec3(.020,.018,.020)+u_tint*.045; }
    }else{
      c+=u_tint*(dots*bands*gate*(.06+.62*warm));
      c+=vec3(.18,.12,.09)*pow(beam,5.)*(.17+.20*u_focus)*gate;
      c+=u_tint*.25*edge*warm;
    }
    gl_FragColor=vec4(c*alpha,alpha);
  }`;
  const shader = (type, source) => {
    const s = gl.createShader(type);
    if (!s) throw new Error("shader");
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      throw new Error("compile");
    }
    return s;
  };
  let program, vertex, fragment, buffer;
  try {
    vertex = shader(gl.VERTEX_SHADER, vs);
    fragment = shader(gl.FRAGMENT_SHADER, fs);
    program = gl.createProgram();
    if (!program) throw new Error("program");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error("link");
    buffer = gl.createBuffer();
    if (!buffer) throw new Error("buffer");
  } catch {
    if (program) gl.deleteProgram(program);
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const ring = (x, z, b) => [
    [-x + b, -z],
    [x - b, -z],
    [x, -z + b],
    [x, z - b],
    [x - b, z],
    [-x + b, z],
    [-x, z - b],
    [-x, -z + b],
  ];
  const inner = ring(1.31, 1.02, 0.116),
    outer = ring(1.349, 1.059, 0.129);
  const data = [];
  const v = (p, y, k) => [p[0], y, p[1], k];
  const tri = (a, b, c) => data.push(...a, ...b, ...c);
  const span = (r1, y1, r2, y2, k) => {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const a = v(r1[i], y1, k),
        b = v(r1[j], y1, k),
        c = v(r2[j], y2, k),
        d = v(r2[i], y2, k);
      tri(a, b, c);
      tri(a, c, d);
    }
  };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    tri(v([0, 0], 0.054, 0), v(inner[i], 0.054, 0), v(inner[j], 0.054, 0));
    tri(v([0, 0], -0.063, 3), v(inner[j], -0.063, 3), v(inner[i], -0.063, 3));
  }
  span(inner, 0.054, outer, 0.029, 2);
  span(outer, 0.029, outer, -0.033, 1);
  span(outer, -0.033, inner, -0.063, 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  gl.useProgram(program);
  const attribute = gl.getAttribLocation(program, "a_vertex");
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 4, gl.FLOAT, false, 0, 0);
  const uniform = Object.fromEntries(
    ["camera", "scale", "move", "tint", "focus", "layer"].map((k) => [
      k,
      gl.getUniformLocation(program, "u_" + k),
    ]),
  );
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  const colors = [
    [1, 0.39, 0.1],
    [1, 0.49, 0.21],
    [0.68, 0.48, 0.99],
  ];
  const clamp = (x, a, b) =>
    Math.min(b, Math.max(a, Number.isFinite(x) ? x : 0));
  const eased = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  let disposed = false;
  const render = (progress, pointerX = 0, pointerY = 0) => {
    if (disposed || gl.isContextLost()) return false;
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    if (cw < 2 || ch < 2) return false;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      1.65,
      1440 / Math.max(cw, ch),
    );
    const w = Math.max(2, Math.round(cw * dpr)),
      h = Math.max(2, Math.round(ch * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const p = clamp(progress, 0, 3),
      px = clamp(pointerX, -1, 1),
      py = clamp(pointerY, -1, 1);
    const yaw = -0.69 + 0.09 * p + 0.1 * px,
      pitch = 0.54 + 0.066 * p + 0.071 * py;
    const scale =
      Math.min(w / 4.22, h / 3.36) *
      2 *
      (1 + 0.075 * Math.sin((Math.PI * p) / 3));
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(
      uniform.camera,
      Math.cos(yaw),
      Math.sin(yaw),
      Math.cos(pitch),
      Math.sin(pitch),
    );
    gl.uniform2f(uniform.scale, scale / w, scale / h);
    for (let i = 2; i >= 0; i--) {
      const current = eased(1 - Math.abs(p - (i + 1)));
      const home = (1 - eased(p)) * (i === 0 ? 0.68 : 0.11);
      const focus = Math.max(home, current);
      const globalSpread = 0.2 + 0.04 * p;
      const before = eased((p - 1.03) * 1.05),
        after = eased((p - 2.02) * 1.05);
      const separation = i === 0 ? 0.16 * before : i === 2 ? -0.15 * after : 0;
      const y =
        (1 - i) * globalSpread +
        separation +
        0.079 * current -
        0.015 +
        py * 0.035;
      const x =
        (i - 1) * 0.057 + (i === 1 ? -0.12 : 0.18) * current + px * 0.057;
      const z = (i - 1) * 0.035 + 0.14 * current;
      gl.uniform3f(uniform.move, x, y, z);
      gl.uniform3fv(uniform.tint, colors[i]);
      gl.uniform1f(uniform.focus, focus);
      gl.uniform1f(uniform.layer, i);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 4);
    }
    return true;
  };
  return {
    render,
    dispose() {
      if (disposed) return;
      disposed = true;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
