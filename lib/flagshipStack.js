// Decorative native WebGL 1. Rendering is driven by the caller's scroll frame.
export function mountStack(canvas) {
  let gl;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      depth: true,
      powerPreference: "default",
    });
  } catch {
    return null;
  }
  if (!gl) return null;
  const vs = `attribute vec4 a_vertex;
  uniform vec4 u_camera;
  uniform vec2 u_scale;
  uniform vec3 u_move;
  uniform vec2 u_pose;
  uniform float u_thickness;
  varying vec3 v_local;
  varying float v_face;
  void main(){
    v_local=a_vertex.xyz; v_face=a_vertex.w;
    float cx=u_pose.x*a_vertex.x+u_pose.y*a_vertex.z;
    float cz=u_pose.x*a_vertex.z-u_pose.y*a_vertex.x;
    vec3 p=vec3(cx,a_vertex.y*u_thickness,cz)+u_move;
    float x=u_camera.x*p.x+u_camera.y*p.z;
    float z=u_camera.x*p.z-u_camera.y*p.x;
    float y=u_camera.z*p.y-u_camera.w*z;
    float d=u_camera.w*p.y+u_camera.z*z;
    gl_Position=vec4(x*u_scale.x,y*u_scale.y,-d*.24,1.-.065*d);
  }`;
  const fs = `precision mediump float;
  uniform vec3 u_tint;
  uniform float u_focus;
  uniform float u_layer;
  varying vec3 v_local;
  varying float v_face;
  void main(){
    vec2 p=v_local.xz;
    float r=min(1.31-abs(p.x),1.02-abs(p.y));
    float rim=1.-smoothstep(.008,.090,r);
    float hard=1.-smoothstep(.008,.027,r);
    float focus=.4+.6*u_focus;
    float lit=exp(-3.3*abs(.76*p.x+1.16*p.y+.12));
    float film=exp(-12.*abs(p.x-p.y*.57-.11));
    float wave=.20*sin(2.7*p.x)+.10*sin(5.3*p.x+.75);
    float pulse=exp(-47.*abs(p.y-wave))+.44*exp(-27.*abs(p.y-wave-.14));
    float engraving=0.;
    if(u_layer<.5){
      vec2 cells=fract(vec2(p.x,p.y-wave)*vec2(26.,31.))-.5;
      float mesh=1.-smoothstep(.11,.24,length(cells));
      engraving=mesh*exp(-5.6*abs(p.y-wave))*.32+pulse*.50;
    }else if(u_layer<1.5){
      float line=1.-smoothstep(.015,.110,abs(fract((p.y+.27)*15.)-.5));
      float broken=step(fract(p.x*3.+floor((p.y+.27)*15.)*.31),.74);
      engraving=line*broken*(.26+.41*lit);
    }else{
      float ridges=exp(-38.*abs(p.y-.48*p.x))+.65*exp(-37.*abs(p.y+.31*p.x))+.47*exp(-35.*abs(.82*p.y+.31*p.x-.36));
      engraving=ridges*(.23+.43*film);
    }
    float gate=smoothstep(.055,.22,r);
    vec3 tint=u_tint,c=vec3(.040,.032,.035);
    if(v_face>2.5) c+=tint*(.04+.10*lit);
    else if(v_face>1.5) c=tint*(.35+.34*focus+.48*lit)+vec3(.58,.46,.33)*(pow(lit,8.)*.60);
    else if(v_face>.5) c+=tint*(.09+.32*lit+.28*exp(-20.*abs(v_local.y+.011)))*focus+tint*(.21*rim*lit);
    else {
      c+=tint*(.065+.086*lit+.095*film)+tint*engraving*gate*(.37+.63*focus);
      c+=tint*(rim*.25+hard*(.22+.44*lit))*focus+vec3(.39,.34,.31)*(pow(lit,6.)*.23+hard*pow(lit,8.)*.36);
    }
    c=c/(1.+max(vec3(0.),c-.43)*.82);
    gl_FragColor=vec4(c,1.);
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
    [
      "camera",
      "scale",
      "move",
      "tint",
      "focus",
      "layer",
      "pose",
      "thickness",
    ].map((k) => [k, gl.getUniformLocation(program, "u_" + k)]),
  );
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  const colors = [
    [1.0, 0.38, 0.075],
    [1.0, 0.65, 0.26],
    [0.68, 0.4, 1.0],
  ];
  const clamp = (x, a, b) =>
    Math.min(b, Math.max(a, Number.isFinite(x) ? x : 0));
  const eased = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  let disposed = false;
  let hitAreas = [];
  const render = (progress, pointerX = 0, pointerY = 0, controls = {}) => {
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
    const orbit = Number.isFinite(controls?.yaw)
      ? controls.yaw % (Math.PI * 2)
      : 0;
    const lift = clamp(controls?.pitch, -0.32, 0.39);
    const zoom = Number.isFinite(controls?.zoom)
      ? clamp(controls.zoom, 0.7, 1.35)
      : 1;
    const spread = clamp(controls?.explode, 0, 1);
    const yaw = -0.63 + 0.12 * p + 0.095 * px + orbit;
    const pitch = clamp(0.58 + 0.035 * p + 0.07 * py + lift, 0.28, 1.09);
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw);
    const cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const scale = Math.min(w / 4.1, h / (3.43 + 0.63 * spread)) * 2 * zoom;
    hitAreas = [];
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(uniform.camera, cy, sy, cp, sp);
    gl.uniform2f(uniform.scale, scale / w, scale / h);
    for (let i = 2; i >= 0; i--) {
      const current = eased(1 - Math.abs(p - (i + 1)));
      const focus = Math.max(0.25 + 0.13 * (1 - eased(p)), current);
      const spacing = 0.42 + 0.32 * spread + 0.038 * p;
      const y = (1 - i) * spacing + 0.135 * current - 0.028;
      const x = (i - 1) * 0.061 + (i === 1 ? -0.33 : 0.28) * current;
      const z = (i - 1) * 0.045 + 0.27 * current;
      const angle =
        (i - 1) * (0.08 + 0.12 * spread) + (i === 1 ? -0.1 : 0.15) * current;
      const cr = Math.cos(angle),
        sr = Math.sin(angle);
      const thickness = [1.76, 0.88, 1.6][i] + 0.21 * current;
      gl.uniform3f(uniform.move, x, y, z);
      gl.uniform2f(uniform.pose, cr, sr);
      gl.uniform1f(uniform.thickness, thickness);
      gl.uniform3fv(uniform.tint, colors[i]);
      gl.uniform1f(uniform.focus, focus);
      gl.uniform1f(uniform.layer, i);
      const points = outer.map(([vx, vz]) => {
        const px = cr * vx + sr * vz + x,
          pz = cr * vz - sr * vx + z;
        const ry = thickness * 0.029 + y;
        const vx2 = cy * px + sy * pz,
          vz2 = cy * pz - sy * px;
        const d = sp * ry + cp * vz2,
          perspective = 1 - 0.065 * d;
        return [
          ((1 + (vx2 * scale) / w / perspective) * cw) / 2,
          ((1 - ((cp * ry - sp * vz2) * scale) / h / perspective) * ch) / 2,
        ];
      });
      hitAreas.unshift({ layer: i + 1, points });
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 4);
    }
    return true;
  };
  const hitTest = (x, y) => {
    if (
      disposed ||
      gl.isContextLost() ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    )
      return null;
    for (const { layer, points } of hitAreas) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [a, b] = points[i],
          [c, d] = points[j];
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
          inside = !inside;
      }
      if (inside) return layer;
    }
    return null;
  };
  return {
    render,
    hitTest,
    dispose() {
      if (disposed) return;
      disposed = true;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
