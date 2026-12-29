// 3D product stage for the hero. Bundled into ../hero3d.js (see README).
import {
  WebGLRenderer, WebGLRenderTarget, HalfFloatType, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Matrix4, Vector2, Vector3, CatmullRomCurve3,
  BufferGeometry, Float32BufferAttribute, Shape, ExtrudeGeometry, CylinderGeometry, CircleGeometry, LatheGeometry, TorusGeometry, TubeGeometry, PlaneGeometry, BoxGeometry, SphereGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, ShadowMaterial, CanvasTexture, PMREMGenerator,
  Box3, Raycaster, DirectionalLight, HemisphereLight, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap, RepeatWrapping, BackSide, DoubleSide
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// stage is the polished disc. It stays dark enough to carry a reflection.
const PALETTE = {
  navy:  { body:"#1b3a68", stage:"#2d5290", stone:"#cfc5b4", alt:"#1b3a68", inside:"#f3eee4", print:"#ffffff" },
  blue:  { body:"#1d50bd", stage:"#2a5fd0", stone:"#d3cabb", alt:"#1d50bd", inside:"#f3eee4", print:"#ffffff" },
  red:   { body:"#9c1a2d", stage:"#8f2034", stone:"#d8c9b8", alt:"#9c1a2d", inside:"#f3eee4", print:"#ffffff" },
  black: { body:"#1f2126", stage:"#3a3f49", stone:"#b9b2a6", alt:"#1f2126", inside:"#f3eee4", print:"#ffffff" },
  ivory: { body:"#e4d7be", stage:"#c0a67d", stone:"#efe6d6", alt:"#e4d7be", inside:"#f6f1e6", print:"#16305a" }
};
const ease = t => 1 - Math.pow(1 - t, 4);
const clamp = t => Math.min(1, Math.max(0, t));

function lights(renderer) {
  // A photo studio seen only in reflections: soft-edged windows and a dark floor.
  const room = new Scene();
  const paint = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };
  const shell = paint(8, 256, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#8d929c"); f.addColorStop(.45, "#5b606b"); f.addColorStop(.56, "#2e3138"); f.addColorStop(1, "#1b1c20"); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  room.add(new Mesh(new SphereGeometry(20, 32, 24), new MeshBasicMaterial({ map:shell, side:BackSide })));
  const soft = paint(128, 128, (g, w, h) => { g.filter = "blur(13px)"; g.fillStyle = "#fff"; g.fillRect(26, 26, w - 52, h - 52); });
  const panel = (w, h, x, y, z, power, tint) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map:soft, transparent:true, color:new Color(tint).multiplyScalar(power), side:DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(9, 17, -11, 5, 5, 9, "#fff2de");
  panel(5, 17, 12, 4, 1, 7, "#e6eeff");
  panel(18, 10, 0, 13, 2, 4.5, "#ffffff");
  panel(5, 11, 5, 3, 14, 2.6, "#ffe9c4");
  const gen = new PMREMGenerator(renderer);
  const map = gen.fromScene(room, 0.012).texture;
  gen.dispose();
  return map;
}

// Tileable noise, the base of every surface texture below.
const N = 256, hash = new Float32Array(N * N); { let k = 7; for (let i = 0; i < hash.length; i++) { k = (k * 16807) % 2147483647; hash[i] = k / 2147483647; } }
function noise(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash[((b % p + p) % p) * N + (a % p + p) % p];
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
const cloud = (x, y, p, n = 5) => { let a = .5, t = 0; for (let i = 0; i < n; i++) { t += a * noise(x * p, y * p, p); p *= 2; a *= .5; } return t; };
function surface(size, repeat, fn, srgb) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"), d = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = Math.min(255, Math.max(0, fn(x / size, y / size, x, y) * 255)), i = (y * size + x) * 4;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; if (srgb) t.colorSpace = SRGBColorSpace; return t;
}
const textures = () => ({
  // Plain canvas weave: threads pass over and under each other, with uneven yarn.
  weave: surface(256, [5, 5], (u, v, x, y) => { const a = Math.floor(x / 8) + Math.floor(y / 8), w = a % 2 ? Math.sin((x % 8 + .5) / 8 * Math.PI) : Math.sin((y % 8 + .5) / 8 * Math.PI); return .2 + .7 * w + .1 * noise(u * 64, v * 64, 64); }),
  leather: surface(256, [4, 4], (u, v) => { const n = Math.abs(noise(u * 40, v * 40, 40) - .5) + Math.abs(noise(u * 74, v * 74, 74) - .5) * .7; return .25 + Math.min(.7, n * 1.7); }),
  powder: surface(256, [5, 5], (u, v) => .3 + .5 * noise(u * 128, v * 128, 128)),
  brushed: surface(256, [1, 1], (u, v) => .7 + .25 * noise(u * 2, v * 128, 128)),
  stone: surface(512, [1, 1], (u, v) => { const band = cloud(u + .12 * cloud(u, v, 4, 3), v * 3, 4); const pit = noise(u * 90, v * 90, 90) > .88 && band > .45 ? .22 : 0; return .7 + band * .36 - pit; }, true),
  marble: surface(512, [1, 1], (u, v) => { const w = cloud(u, v, 3), vein = Math.pow(1 - Math.abs(Math.sin((u * 2 + v + w * 2.6) * Math.PI)), 14), fine = Math.pow(1 - Math.abs(Math.sin((u - v * 2 + w * 3.4) * Math.PI)), 26); return .5 + .22 * cloud(u, v, 6) + vein * .34 + fine * .2; }, true)
});

// A flat band that follows a path: straps, ribbon and bow loops.
function strip(points, width, thick, across, steps = 60) {
  const curve = new CatmullRomCurve3(points), pos = [], uv = [], idx = [], A = new Vector3(), side = new Vector3(), up = new Vector3();
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = curve.getPointAt(t); curve.getTangentAt(t, A);
    side.copy(typeof across === "function" ? across(t, A) : across).addScaledVector(A, -side.dot(A)).normalize(); up.crossVectors(A, side);
    // Four faces, each with its own corners, so edges stay crisp.
    for (let f = 0; f < 4; f++) for (const [a, b] of [ring[f], ring[(f + 1) % 4]]) {
      pos.push(c.x + side.x * a * width / 2 + up.x * b * thick / 2, c.y + side.y * a * width / 2 + up.y * b * thick / 2, c.z + side.z * a * width / 2 + up.z * b * thick / 2);
      uv.push((a + 1) / 2 * .12, t);
    }
    if (i) for (let f = 0; f < 4; f++) { const p = (i - 1) * 8 + f * 2, q = i * 8 + f * 2; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const path = list => list.map(p => new Vector3(...p));
function board(w, h, d, r) {
  const s = new Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const e = .009, g = new ExtrudeGeometry(s, { depth:d - 2 * e, bevelThickness:e, bevelSize:e, bevelOffset:-e, bevelSegments:4, curveSegments:12 }); g.translate(0, 0, -d / 2 + e); return g;
}
// One soft shadow where an object meets the surface.
const contactMap = () => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgba(0,0,0,.95)"); f.addColorStop(.55, "rgba(0,0,0,.62)"); f.addColorStop(.75, "rgba(0,0,0,.2)"); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c); };

function sprig(leaves, seed) {
  const g = new Group(), stem = new CatmullRomCurve3(path([[0, 0, 0], [.08, .5, .05], [-.02, 1, .1], [.1, 1.5, .04], [.05, 1.95, 0]]));
  const bark = new MeshStandardMaterial({ color:"#6b5b45", roughness:.9 });
  g.add(new Mesh(new TubeGeometry(stem, 40, .013, 6), bark));
  const geo = new PlaneGeometry(1, 1, 8, 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .5, w = Math.pow(Math.sin(Math.PI * Math.pow(y, .8)), .8) * .3; p.setXYZ(i, x * w, y, Math.abs(x) * w * .5 - y * y * .22); }
  geo.computeVertexNormals();
  const mesh = new InstancedMesh(geo, new MeshPhysicalMaterial({ color:"#ffffff", roughness:.52, side:DoubleSide, sheen:.4, sheenColor:"#dfeadb", sheenRoughness:.5 }), leaves), o = new Object3D(), c = new Color();
  for (let i = 0; i < leaves; i++) {
    const t = .12 + .88 * i / (leaves - 1), rnd = hash[seed + i * 13], at = stem.getPointAt(t), turnBy = i * 2.4 + rnd;
    o.position.copy(at); o.rotation.set(0, turnBy, 0); o.rotateX(.55 + rnd * .6 - t * .3); o.scale.setScalar(.34 + .2 * Math.sin(t * Math.PI) + rnd * .06); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(rnd > .5 ? "#6f8a6a" : "#587257").offsetHSL(0, 0, (rnd - .5) * .07));
  }
  g.add(mesh); g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g;
}

// Draws the brand name, on two lines when that lets it be larger.
function label(w, h) {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const g = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  const size = lines => {
    g.font = "600 100px BrandPrint, Arial, sans-serif";
    const wide = Math.max(...lines.map(l => g.measureText(l).width), 1);
    return Math.min(w * .92 / wide * 100, h * .9 / lines.length / 1.02, h * .66);
  };
  return { texture, set(name) {
    const words = name.split(/\s+/); let best = [name];
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      if (size(two) > size(best) * 1.02) best = two;
    }
    const px = size(best);
    g.clearRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = `600 ${px}px BrandPrint, Arial, sans-serif`;
    best.forEach((l, i) => g.fillText(l, w / 2, h / 2 + px * (.34 + (i - (best.length - 1) / 2) * 1)));
    texture.needsUpdate = true;
  } };
}

function mount({ host, name, color, still, onFocus = () => {}, onMove = () => {}, onSelect = () => {} }) {
  const phone = matchMedia("(pointer:coarse)").matches;
  const renderer = new WebGLRenderer({ antialias:true, alpha:true, powerPreference:"high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement; canvas.setAttribute("aria-hidden", "true"); host.append(canvas);
  const scene = new Scene(); scene.environment = lights(renderer); scene.environmentIntensity = .72;
  const camera = new PerspectiveCamera(24, 1, .1, 60);
  scene.add(new HemisphereLight("#ffffff", "#8a90a0", .22));
  const key = new DirectionalLight("#ffeccd", 2.9); key.position.set(-4.5, 8, 6); key.castShadow = true;
  key.shadow.mapSize.setScalar(phone ? 1024 : 2048); key.shadow.radius = 7; key.shadow.bias = -.0004; key.shadow.normalBias = .035;
  Object.assign(key.shadow.camera, { left:-5, right:5, top:6, bottom:-4, near:1, far:24 }); scene.add(key);
  const rim = new DirectionalLight("#cfe0ff", 1.5); rim.position.set(5, 5, -6); scene.add(rim);

  let palette = PALETTE[color];
  const reveal = { value:still ? 1.1 : -.1 };
  const tex = textures(), mirror = { map:{ value:null }, matrix:{ value:new Matrix4() } };
  const mat = {
    body: new MeshPhysicalMaterial({ color:palette.body, roughness:.42, metalness:.08, bumpMap:tex.powder, bumpScale:.25, clearcoat:.45, clearcoatRoughness:.32 }),
    glaze: new MeshPhysicalMaterial({ color:palette.body, roughness:.18, clearcoat:.8, clearcoatRoughness:.08 }),
    cloth: new MeshPhysicalMaterial({ color:palette.body, roughness:.96, bumpMap:tex.weave, bumpScale:1.1, sheen:.35, sheenRoughness:.7, sheenColor:"#8f97a8", side:DoubleSide }),
    leather: new MeshPhysicalMaterial({ color:palette.body, roughness:.58, bumpMap:tex.leather, bumpScale:.32, clearcoat:.12, clearcoatRoughness:.5 }),
    card: new MeshPhysicalMaterial({ color:palette.body, roughness:.72, bumpMap:tex.powder, bumpScale:.35 }),
    alt: new MeshPhysicalMaterial({ color:palette.alt, roughness:.2, clearcoat:1, clearcoatRoughness:.06 }),
    stage: new MeshPhysicalMaterial({ color:palette.stage, map:tex.marble, roughness:.24, clearcoat:.5, clearcoatRoughness:.12 }),
    stone: new MeshStandardMaterial({ color:palette.stone, map:tex.stone, bumpMap:tex.stone, bumpScale:1.6, roughness:.86 }),
    gold: new MeshPhysicalMaterial({ color:"#e3b257", roughness:.26, roughnessMap:tex.brushed, metalness:1 }),
    ribbon: new MeshPhysicalMaterial({ color:"#c98f34", roughness:.38, metalness:.28, sheen:1, sheenRoughness:.3, sheenColor:"#ffe2a6", bumpMap:tex.brushed, bumpScale:.12, side:DoubleSide }),
    steel: new MeshPhysicalMaterial({ color:"#d9dbde", roughness:.3, metalness:1, anisotropy:.6 }),
    paper: new MeshStandardMaterial({ color:"#efe5d2", roughness:.95, bumpMap:surface(128, [1, 1], (u, v, x) => x % 3 ? .8 : .1), bumpScale:1.2 }),
    coffee: new MeshPhysicalMaterial({ color:"#2a1206", roughness:.12, clearcoat:1, clearcoatRoughness:.03 })
  };
  for (const m of Object.values(mat)) m.dithering = true;
  // The disc is polished: it mirrors the set, softly blurred and stronger at a low angle.
  mat.stage.onBeforeCompile = s => {
    s.uniforms.mirrorMap = mirror.map; s.uniforms.mirrorMatrix = mirror.matrix;
    s.vertexShader = "uniform mat4 mirrorMatrix;varying vec4 vMirror;varying float vTop;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvMirror = mirrorMatrix * modelMatrix * vec4(transformed, 1.0); vTop = smoothstep(.6, .98, normal.y);");
    s.fragmentShader = "uniform sampler2D mirrorMap;varying vec4 vMirror;varying float vTop;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `
      if (vTop > .01) {
        vec2 at = vMirror.xy / vMirror.w; vec4 sum = vec4(0.0);
        float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
        for (int i = 0; i < 14; i++) { float d = sqrt((float(i) + .5) / 14.0) * .011; float q = float(i) * 2.39996 + a; vec4 m = texture2D(mirrorMap, at + vec2(cos(q), sin(q)) * d); if (max(m.r, max(m.g, m.b)) < 60.0) sum += vec4(min(m.rgb, vec3(3.0)), m.a); } // drop overflowed highlights
        sum /= 14.0;
        float facing = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        outgoingLight = mix(outgoingLight, sum.rgb / max(sum.a, .001), sum.a * vTop * (.1 + .62 * facing));
      }
      #include <opaque_fragment>`);
  };
  // Screen-printed ink, white on color and navy on ivory.
  const printMaterial = map => {
    const m = new MeshPhysicalMaterial({ map, transparent:true, color:palette.print, metalness:0, roughness:.55, emissive:palette.print, emissiveIntensity:.08, polygonOffset:true, polygonOffsetFactor:-2, depthWrite:false });
    // The name is pressed on from left to right with a bright leading edge.
    m.onBeforeCompile = s => {
      s.uniforms.reveal = reveal;
      s.fragmentShader = "uniform float reveal;\n" + s.fragmentShader
        .replace("#include <map_fragment>", "#include <map_fragment>\nif (vMapUv.x > reveal) discard;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0,.78,.4) * smoothstep(.12, 0.0, reveal - vMapUv.x) * 1.6;");
    };
    return m;
  };
  const wide = label(1024, 512), band = label(1024, 288);
  const printWide = printMaterial(wide.texture), printBand = printMaterial(band.texture);
  const add = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const m = new Mesh(geo, material); m.position.set(x, y, z);
    if (material.transparent) m.renderOrder = 2; else { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m); return m;
  };
  const turn = new Group(); scene.add(turn);
  const items = [], blob = contactMap(), contacts = [];
  const item = (x, y, z, ry, delay) => { const holder = new Group(), g = new Group(); holder.position.set(x, y, z); holder.rotation.y = ry; holder.add(g); turn.add(holder); items.push({ g, delay }); return g; };
  // Contact shadows sit beside the item so they stay on the surface while it drops in.
  const contact = (g, w, d, dark = .8, x = 0, z = 0) => {
    const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map:blob, transparent:true, depthWrite:false, color:"#000", opacity:dark }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .004, z); m.renderOrder = 1; g.parent.add(m); contacts.push({ m, dark, lift:0, item:items[items.length - 1] });
  };

  // Stage and stone risers
  const disc = (r, h, bevel, seg = 128) => { const pts = [[0, 0], [r - .02, 0], [r, .02]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([r - bevel + Math.cos(a) * bevel, h - bevel + Math.sin(a) * bevel]); } pts.push([0, h]); return new LatheGeometry(pts.map(p => new Vector2(...p)), seg); };
  const flatUV = (geo, k) => { const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) if (n.getY(i) > .7) u.setXY(i, p.getX(i) * k + .5, p.getZ(i) * k + .5); else u.setXY(i, u.getX(i) * 2, p.getY(i) * k); return geo; };
  const top = add(turn, flatUV(disc(2.55, .24, .05), .19), mat.stage, 0, -.24, 0);
  add(turn, flatUV(disc(.86, .62, .03, 96), .5), mat.stone, -1.35, 0, -.25);
  add(turn, flatUV(disc(.62, .3, .03, 96), .5), mat.stone, 1.62, 0, -.15);
  for (const [r, x, z] of [[.86, -1.35, -.25], [.62, 1.62, -.15]]) { const m = new Mesh(new PlaneGeometry(r * 2.55, r * 2.55), new MeshBasicMaterial({ map:blob, transparent:true, depthWrite:false, color:"#000", opacity:.75 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .003, z); m.renderOrder = 1; turn.add(m); }

  { // Canvas tote with a soft, open body
    const g = item(.12, 0, -.95, -.04, 0);
    const W = 2.3, H = 2.35, D = .66;
    // One surface function shapes the cloth and the print, so the name follows every fold.
    const fold = (x, y, f) => {
      const k = y / H, side = Math.cos(clamp(Math.abs(x) / (W / 2)) * Math.PI / 2);
      const belly = f * D / 2 * Math.pow(side, .55) * (.5 + .5 * Math.sin((1 - k) * 2.1 + .5));
      const drape = Math.sin(x * 3.1 + f + k * 2.4) * .034 * k + Math.sin(x * 7.3 - k * 3) * .011 * k + Math.sin(k * 9 + x * 2.2) * .014 * (1 - k);
      const pull = -Math.exp(-Math.pow((Math.abs(x) - .52) / .16, 2)) * .03 * f * k * k;
      return belly + (drape + pull) * side;
    };
    const rim = x => -.05 * Math.cos(x / W * Math.PI * 2) * .6 - .035 * Math.pow(Math.abs(x) / (W / 2), 2);
    const place = (x, y, f, lift = 0) => [x * (1 + .045 * y / H - .02 * Math.sin(y / H * Math.PI)), y + rim(x) * Math.pow(y / H, 3), fold(x, y, f) + lift * f];
    const sheet = (w, h, y0, f, lift, sx, sy) => { const geo = new PlaneGeometry(w, h, sx, sy), p = geo.attributes.position; const u = geo.attributes.uv; if (h < .3) for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * h / H); for (let i = 0; i < p.count; i++) p.setXYZ(i, ...place(p.getX(i), Math.max(0, p.getY(i) + y0), f, lift)); geo.computeVertexNormals(); return geo; };
    for (const f of [1, -1]) {
      add(g, sheet(W, H, H / 2, f, 0, 72, 64), mat.cloth);
      add(g, sheet(W * .998, .17, H - .085, f, .011, 72, 6), mat.cloth); // folded hem
    }
    const thread = new MeshStandardMaterial({ color:"#c9a25a", roughness:.7 });
    const stitch = new InstancedMesh(new BoxGeometry(.034, .008, .008), thread, 120), o = new Object3D(); let n = 0;
    const sew = (x, y, up) => { o.position.set(...place(x, y, 1, .017)); o.rotation.set(0, 0, up ? Math.PI / 2 : 0); o.updateMatrix(); if (n < 120) stitch.setMatrixAt(n++, o.matrix); };
    for (let x = -W / 2 + .05; x < W / 2 - .03; x += .056) sew(x, H - .15);
    for (const hx of [-.52, .52]) for (let i = 0; i < 5; i++) { const y = 1.96 + i * .055; o.position.set(hx - .055, y, fold(hx - .055, y, 1) + .044); o.rotation.set(0, 0, Math.PI / 2); o.updateMatrix(); stitch.setMatrixAt(n++, o.matrix); o.position.x = hx + .055; o.position.z = fold(hx + .055, y, 1) + .044; o.updateMatrix(); stitch.setMatrixAt(n++, o.matrix); }
    stitch.count = n; g.add(stitch);
    for (const f of [1, -1]) {
      const z = y => fold(.52, y, f) + .028 * f, lean = f > 0 ? .06 : -.1;
      const pts = path([[-.52, 1.9, z(1.9)], [-.522, 2.12, z(2.12)], [-.525, 2.33, z(2.33)], [-.5, 2.66, z(2.3) + lean * .4], [-.36, 2.98, lean + f * .08], [0, 3.13 - (f > 0 ? .05 : 0), lean + f * .05], [.36, 2.98, lean + f * .08], [.5, 2.66, z(2.3) + lean * .4], [.525, 2.33, z(2.33)], [.522, 2.12, z(2.12)], [.52, 1.9, z(1.9)]]);
      // The band lies flat on the bag and arches with its face to the front.
      add(g, strip(pts, .155, .026, (t, a) => new Vector3(a.y, -a.x, 0), 110), mat.cloth);
    }
    add(g, sheet(1.56, .78, 1.5, 1, .014, 60, 30), printWide);
    contact(g, 3.1, 1.35, .9);
  }
  { // Powder-coated bottle, name running up the side
    const g = item(1.62, .3, -.15, -.12, .16);
    const prof = new CatmullRomCurve3(path([[.38, .07, 0], [.38, .5, 0], [.38, 1, 0], [.38, 1.42, 0], [.372, 1.56, 0], [.335, 1.7, 0], [.265, 1.82, 0], [.218, 1.91, 0], [.206, 2, 0]])).getSpacedPoints(48).map(p => [p.x, p.y]);
    const base = [[0, .012], [.3, .012], [.32, 0], [.35, .003], [.37, .02], [.379, .045]];
    add(g, new LatheGeometry([...base, ...prof].map(p => new Vector2(...p)), 96), mat.body);
    add(g, new LatheGeometry([[.2, 0], [.214, .004], [.218, .02], [.214, .04], [.2, .044]].map(p => new Vector2(...p)), 72), mat.gold, 0, 2.0, 0);
    const cap = [[0, 0], [.214, 0], [.224, .01], [.226, .03], [.226, .2], [.222, .225], [.208, .243], [.185, .25], [.17, .244], [0, .244]];
    add(g, new LatheGeometry(cap.map(p => new Vector2(...p)), 96), mat.steel, 0, 2.05, 0);
    // Rotate the texture coordinates so the name reads upward.
    const arc = .956, geo = new CylinderGeometry(.3825, .3825, 1.3, 40, 1, true, -arc / 2, arc), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, 1 - u); }
    add(g, geo, printBand, 0, .78, 0);
    contact(g, 1.12, 1.12, .85);
  }
  { // Ceramic mug of coffee
    const g = item(-.52, 0, .98, .12, .3);
    const prof = [[0, .025], [.36, .025], [.375, 0], [.4, 0], [.43, .02], [.455, .06], [.468, .12], [.47, .2], [.47, .84], [.468, .885], [.461, .908], [.449, .918], [.437, .908], [.43, .885], [.428, .8], [.428, .12], [0, .1]];
    add(g, new LatheGeometry(prof.map(p => new Vector2(...p)), 112), mat.alt);
    const liner = mat.glaze.clone(); liner.side = BackSide; liner.name = "inside";
    add(g, new CylinderGeometry(.4265, .4265, .74, 72, 1, true), liner, 0, .5, 0);
    add(g, new CircleGeometry(.427, 64).rotateX(-Math.PI / 2), mat.coffee, 0, .74, 0).castShadow = false;
    const crema = new Mesh(new TorusGeometry(.416, .009, 8, 72).rotateX(Math.PI / 2), new MeshStandardMaterial({ color:"#8a5426", roughness:.5 })); crema.position.y = .741; g.add(crema);
    const grip = new CatmullRomCurve3(path([[-.45, .74, 0], [-.55, .765, 0], [-.68, .72, 0], [-.745, .58, 0], [-.725, .42, 0], [-.63, .29, 0], [-.52, .235, 0], [-.44, .225, 0]]));
    const h = add(g, new TubeGeometry(grip, 80, .05, 20), mat.glaze); h.scale.z = 1.3;
    add(g, new CylinderGeometry(.4728, .4728, .4, 48, 1, true, -.846, 1.692), printWide, 0, .47, 0);
    contact(g, 1.32, 1.32, .92); contact(g, .8, .4, .4, -.55, .02);
  }
  // Steam: one soft, slow plume above the cup.
  const steam = new Mesh(new PlaneGeometry(.8, 1.35), new ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ t:{ value:0 }, on:{ value:0 } },
    vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float t,on;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=v;p.x+=(n(vec2(p.y*2.2-t*.35,3.))-.5)*.5*p.y;
        float w=mix(.13,.3,p.y),body=exp(-pow((p.x-.5)/w,2.));
        float a=n(vec2(p.x*5.,p.y*3.-t*.55))*.6+n(vec2(p.x*11.,p.y*6.-t*.9))*.4;
        a=smoothstep(.38,.85,a)*body*smoothstep(0.,.16,p.y)*smoothstep(1.,.35,p.y);
        gl_FragColor=vec4(vec3(1.),a*.5*on);}` }));
  steam.position.set(0, 1.38, 0); steam.renderOrder = 5; items[2].g.add(steam);

  { // Notebook with rounded boards, page block, elastic and pen
    const g = item(.68, 0, 1.02, -.2, .42);
    const book = items[3].book = new Group(); book.position.set(0, .015, 0); book.rotation.x = -.16; g.add(book);
    add(book, board(1.02, 1.4, .034, .07), mat.leather, 0, .7, .085);
    add(book, board(1.02, 1.4, .034, .07), mat.leather, 0, .7, -.085);
    add(book, new RoundedBoxGeometry(.05, 1.39, .2, 5, .024), mat.leather, -.488, .7, 0);
    add(book, new RoundedBoxGeometry(.95, 1.34, .138, 3, .02), mat.paper, -.015, .7, 0);
    add(book, new RoundedBoxGeometry(.036, 1.408, .212, 3, .006), mat.ribbon, .38, .7, 0);
    add(book, strip(path([[-.3, .04, .02], [-.3, -.005, .1], [-.29, -.01, .2], [-.27, -.012, .3]]), .04, .005, new Vector3(1, 0, 0), 20), mat.ribbon);
    add(book, new PlaneGeometry(.76, .38), printWide, -.06, .84, .1035);
    contact(g, 1.4, .72, .9);
    const pen = items[3].pen = new Group(); pen.position.set(.67, .037, .24); pen.rotation.set(0, .5, Math.PI / 2); g.add(pen);
    const barrel = [[0, -.4], [.03, -.4], [.036, -.3], [.037, 0], [.036, .3], [.031, .395], [.02, .41], [0, .41]];
    add(pen, new LatheGeometry(barrel.map(p => new Vector2(...p)), 32), mat.glaze); add(pen, new CylinderGeometry(.0385, .0385, .04, 32), mat.gold, 0, .02, 0);
    add(pen, new LatheGeometry([[0, -.55], [.006, -.545], [.012, -.5], [.03, -.402], [0, -.4]].map(p => new Vector2(...p)), 32), mat.gold);
    add(pen, new RoundedBoxGeometry(.012, .26, .016, 3, .005), mat.gold, -.046, .25, 0);
    contact(g, 1.15, .2, .7, .67, .24); contacts[contacts.length - 1].m.rotation.z = .5;
  }
  { // Gift box with a satin ribbon and a tied bow
    const g = item(-1.35, .62, -.25, .34, .08);
    add(g, new RoundedBoxGeometry(1.02, .62, 1.02, 5, .014), mat.card, 0, .31, 0);
    add(g, new RoundedBoxGeometry(1.08, .19, 1.08, 5, .014), mat.card, 0, .68, 0);
    const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), b = .26;
    const wrap = (sx, sy, sz) => add(g, new RoundedBoxGeometry(sx, sy, sz, 3, .005), mat.ribbon, 0, 0, 0);
    wrap(.14, .6, 1.03).position.set(b, .3, 0); wrap(.14, .2, 1.092).position.set(b, .681, 0);
    wrap(1.03, .6, .14).position.set(0, .3, 0); wrap(1.092, .2, .14).position.set(0, .6815, 0);
    for (const s of [1, -1]) {
      add(g, strip(path([[b, .81, 0], [b + s * .13, .95, .03], [b + s * .31, 1.03, .03], [b + s * .42, .95, .01], [b + s * .36, .84, 0], [b + s * .18, .8, -.01], [b, .81, 0]]), .15, .008, Z, 64), mat.ribbon);
      add(g, strip(path([[b, .815, .02], [b + s * .12, .83, .14], [b + s * .2, .8, .3], [b + s * .27, .79, .45]]), .11, .007, t => new Vector3(1, s * -.15 * t, -s * .45), 32), mat.ribbon);
    }
    const knot = add(g, new SphereGeometry(.07, 32, 20), mat.ribbon, b, .825, .005); knot.scale.set(.85, .72, 1.15);
    add(g, new PlaneGeometry(.64, .32), printWide, -.17, .34, .5125);
    // The ribbon crosses the front, so the name sits beside it.
    contact(g, 1.55, 1.55, .85);
  }
  // Eucalyptus: one stem on the stage, one out of frame that only casts its shadow.
  const branch = item(-1.86, .05, 1.36, 0, .5), leafy = sprig(17, 40); leafy.rotation.set(-.12, .3, -1.6); leafy.scale.setScalar(.52); branch.add(leafy); contact(branch, 1.25, .5, .5, .55, 0);
  const shade = sprig(38, 300); shade.position.set(-1.9, 7.6, -.4); shade.rotation.set(.2, 0, -2.1); shade.scale.setScalar(1.45); scene.add(shade);
  const wall = new Mesh(new PlaneGeometry(26, 18), new ShadowMaterial({ opacity:.17 })); wall.position.set(0, 8.76, -3.3); wall.receiveShadow = true; scene.add(wall);
    const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity:.42 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.24; floor.receiveShadow = true; scene.add(floor);

  const tint = { body:["body", "cloth", "leather", "glaze", "card"], alt:["alt"], stage:["stage"], stone:["stone"] };
  const inner = []; turn.traverse(o => { if (o.material?.name === "inside") inner.push(o.material); });
  const applied = {}; for (const k of ["body", "alt", "stage", "stone", "inside", "print"]) applied[k] = new Color(palette[k]);
  function paint(t) {
    for (const k in applied) applied[k].lerp(new Color(palette[k]), t);
    for (const k in tint) tint[k].forEach(m => mat[m].color.copy(applied[k]));
    inner.forEach(m => m.color.copy(applied.inside)); [printWide, printBand].forEach(m => { m.color.copy(applied.print); m.emissive.copy(applied.print); });
  }
  paint(1);

  // Items the visitor can point at. Each springs up and turns to face them.
  // The hit boxes stay at rest, so an item does not slip out from under the pointer when it rises.
  const holderOf = node => node.parent.parent === turn ? node.parent : node.parent.parent;
  const part = (id, node, up, forward, grow, pad = 0) => {
    const box = new Box3(), size = new Vector3(), base = { p:node.position.clone(), r:node.rotation.clone() };
    node.position.set(0, 0, 0); node.rotation.set(0, 0, 0); node.updateMatrixWorld(true);
    const inv = new Matrix4().copy(node.matrixWorld).invert(), b = new Box3();
    node.traverse(o => { if (o.isMesh && o !== steam) { o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(new Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
    box.expandByScalar(pad); box.getSize(size);
    const hit = new Mesh(new BoxGeometry(size.x, size.y, size.z)), rest = new Group();
    box.getCenter(hit.position); hit.visible = false; hit.userData.id = id; rest.position.copy(base.p); rest.rotation.copy(base.r); rest.add(hit); holderOf(node).add(rest);
    node.position.copy(base.p); node.rotation.copy(base.r);
    return { id, node, base, box, hit, up, forward, grow, p:0, v:0, contacts:[] };
  };
  const parts = [part("tote", items[0].g, .16, .05, .06), part("bottle", items[1].g, .26, .35, .1), part("mug", items[2].g, .34, .25, .15), part("gift", items[4].g, .34, .3, .12), part("notebook", items[3].book, .3, .2, .1), part("pen", items[3].pen, .62, .5, .75, .11)];
  for (const c of contacts) { const i = items.indexOf(c.item); c.part = i === 3 ? parts[c.m.position.x > .3 ? 5 : 4] : parts[[0, 1, 2, 0, 3][i]]; if (i > 4) c.part = null; }

  let dpr = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2), W = 0, H = 0;
  function resize() {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    // The stage box sits over part of the hero, so the set is always centred in its own box.
    camera.aspect = W / H;
    const fit = Math.max(4.15 / 2, 5.75 / 2 / camera.aspect);
    const dist = fit / Math.tan(12 * Math.PI / 180) + 1.6;
    camera.position.set(0, 1.35 + dist * .2, dist); camera.lookAt(0, 1.32, 0); camera.updateProjectionMatrix();
    eye.copy(camera); eye.position.y *= -1; eye.up.set(0, -1, 0); eye.lookAt(0, -1.32, 0); eye.updateMatrixWorld();
    mirror.matrix.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    pool.setSize(Math.round(W * dpr * .5), Math.round(H * dpr * .5)); draw();
  }
  // The set is drawn once from below the stage for the reflection, then once for real.
  const eye = new PerspectiveCamera(), pool = new WebGLRenderTarget(4, 4, { type:HalfFloatType, samples:phone ? 0 : 2 }), hidden = [top, floor, wall, shade, steam]; mirror.map.value = pool.texture;
  let skip = 1, tick = 0;
  function draw() {
    if (tick++ % skip === 0) reflect();
    renderer.render(scene, camera);
  }
  function reflect() {
    hidden.forEach(o => o.visible = false); contacts.forEach(c => c.m.visible = false);
    renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(pool); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(null);
    hidden.forEach(o => o.visible = true); contacts.forEach(c => c.m.visible = true);
    renderer.shadowMap.autoUpdate = true;
  }

  const start = performance.now();
  let clock = still ? 2 : 0, idle = clock, sway = 0, last = start, raf = 0, visible = true, paused = false, intro = still ? 9 : 0, press = still ? 9 : -1.7, spin = 9;
  let aim = 0, look = 0, drag = 0, held = false, slow = 0, frames = 0;
  const g3 = (g, e, i) => { g.position.set(0, (1 - e) * 2.6, 0); g.rotation.y = (1 - e) * -1.7; g.scale.setScalar(.72 + .28 * e); };
  let focus = null, dwell = 0;
  const ray = new Raycaster(), at = new Vector2(), corner = new Vector3();
  function pick(e) {
    if (intro < 2.2) return null;
    const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    turn.updateMatrixWorld(true); ray.setFromCamera(at, camera);
    const hit = ray.intersectObjects(parts.map(q => q.hit), false)[0]; if (hit) return hit.object.userData.id;
    // The raised item still counts where it has moved past its hit box.
    return focus && ray.intersectObjects([focus.node], true).some(h => h.object !== steam) ? focus.id : null;
  }
  function setFocus(id) {
    clearTimeout(dwell); dwell = 0; const next = parts.find(q => q.id === id) || null; if (next === focus) return;
    focus = next; onFocus(focus?.id || null); if (still) place(); else wake();
  }
  // Where the item is on the page, so its details can sit beside it.
  function place() {
    if (!focus) return; let l = 1e9, t = 1e9, r = -1e9, d = -1e9;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? focus.box.max.x : focus.box.min.x, i & 2 ? focus.box.max.y : focus.box.min.y, i & 4 ? focus.box.max.z : focus.box.min.z).applyMatrix4(focus.node.matrixWorld).project(camera);
      const x = (corner.x + 1) / 2 * W, y = (1 - corner.y) / 2 * H; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); d = Math.max(d, y);
    }
    onMove(focus.id, { left:l, right:r, top:t, bottom:d, width:W, height:H });
  }
  function rise(dt) {
    for (const q of parts) { q.v += ((q === focus ? 1 : 0) - q.p) * 150 * dt; q.v *= Math.exp(-15 * dt); q.p += q.v * dt; if (q !== focus && Math.abs(q.p) + Math.abs(q.v) < .002) q.p = q.v = 0; }
  }
  function lift() {
    const most = Math.max(0, ...parts.map(q => q.p));
    for (const q of parts) {
      const { node, base, p } = q, own = node === items[3].book || node === items[3].pen, holder = holderOf(node);
      if (own) { node.position.copy(base.p); node.rotation.copy(base.r); node.scale.setScalar(1); }
      const yaw = holder.rotation.y + turn.rotation.y, away = 1 - .04 * clamp(most - p); // the others step back a little
      node.scale.multiplyScalar(away * (1 + q.grow * p)); if (!p) continue;
      node.position.y += (q.up + Math.sin(sway * 1.7) * .018) * p; node.position.x -= Math.sin(yaw) * q.forward * p; node.position.z += Math.cos(yaw) * q.forward * p;
      if (q.id === "pen") { node.rotation.z -= .62 * p; node.rotation.y -= (yaw + .45) * p; }
      else node.rotation.y += (-Math.atan2(Math.sin(yaw), Math.cos(yaw)) * .8 + Math.sin(sway * 1.1) * .07) * p + Math.sin(clamp(p) * Math.PI) * .22;
    }
  }
  function pose() {
    items.forEach((it, i) => {
      const t = clamp((intro - it.delay) / 1.5), e = ease(t); it.t = e;
      g3(it.g, e, i);
    });
    contacts.forEach(c => { const p = c.part ? clamp(c.part.p) : 0; c.m.material.opacity = c.dark * Math.pow(c.item.t, 6) * (1 - .6 * p); });
    reveal.value = press > 8 ? 1.1 : -.1 + 1.3 * ease(clamp(press / 1.6));
    const s = clamp(spin / 2.1), whirl = s * s * s * (s * (s * 6 - 15) + 10) * Math.PI * 2;
    turn.rotation.y = (1 - ease(clamp(intro / 1.9))) * -1.1 + Math.sin(idle * .34) * .16 + look + drag + whirl;
    lift();
    // Breathing: the light swells, the leaves sway, the cloth and steam keep moving.
    const breath = Math.sin(clock * .9);
    key.intensity = 2.9 + breath * .14; turn.position.y = breath * .012;
    shade.rotation.z = -2.1 + Math.sin(clock * .5) * .07; shade.rotation.x = .2 + Math.sin(clock * .73) * .06; leafy.rotation.y = .3 + Math.sin(clock * .8) * .025;
    steam.rotation.y = -turn.rotation.y - .12; steam.material.uniforms.t.value = clock; steam.material.uniforms.on.value = clamp((intro - 1.8) / 1.5);
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000), real = now - last; last = now;
    intro += dt; press += dt; spin += dt; if (!paused) { clock += dt; idle += dt * (focus ? .12 : 1); }
    if (!paused) sway += dt; rise(dt);
    look += (aim - look) * (1 - Math.exp(-dt * 2.6)); if (!held) drag *= Math.exp(-dt * 1.3);
    if (spin > .35) paint(1 - Math.exp(-dt * 5));
    pose(); draw(); place();
    if (real < 250) { slow += real; if (++frames === 45) { if (slow / 45 > 24) skip = Math.min(3, skip + 1); if (slow / 45 > 26 && dpr > 1) { dpr = Math.max(1, dpr * .75); if (dpr < 1.3) key.shadow.radius = 4; resize(); } slow = frames = 0; } }
    const busy = !paused || parts.some(q => Math.abs((q === focus ? 1 : 0) - q.p) > .002 || Math.abs(q.v) > .01) || held || intro < 3.5 || press < 1.7 || spin < 3 || Math.abs(aim - look) > .002 || Math.abs(drag) > .004;
    if (visible && !document.hidden && busy) raf = requestAnimationFrame(frame);
  }
  function wake() { if (still) { pose(); draw(); } else if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  let current = "";
  function setName(value) { current = value || "Your brand"; wide.set(current); band.set(current); if (still) draw(); }
  setName(name);
  new ResizeObserver(resize).observe(host); resize(); pose(); draw();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) setFocus(null); if (visible && !still) wake(); }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!still) wake(); });
  // Pointing shows an item, a click opens it. On touch the first tap shows and the second opens.
  let tap = null;
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || e.buttons) return;
    const id = pick(e); canvas.style.cursor = id ? "pointer" : "";
    if (id === (focus?.id || null)) { clearTimeout(dwell); dwell = 0; hover = id; return; }
    if (id === hover && dwell) return; hover = id; clearTimeout(dwell); dwell = setTimeout(() => setFocus(id), id ? 50 : 160);
  });
  let hover = null;
  canvas.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") { hover = null; clearTimeout(dwell); dwell = setTimeout(() => setFocus(null), 160); } });
  canvas.addEventListener("pointerdown", e => { tap = { x:e.clientX, y:e.clientY }; });
  canvas.addEventListener("pointerup", e => {
    const moved = !tap || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 7; tap = null; if (moved || e.button) return;
    const id = pick(e); if (id && (e.pointerType !== "touch" || focus?.id === id)) onSelect(id); else setFocus(id);
  });
  if (!still) {
    if (matchMedia("(hover:hover) and (pointer:fine)").matches) addEventListener("pointermove", e => { if (visible && !paused) { aim = (e.clientX / innerWidth - .5) * .34; wake(); } }, { passive:true });
    let from = 0;
    canvas.addEventListener("pointerdown", e => { held = true; from = e.clientX - drag * 160; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; });
    canvas.addEventListener("pointermove", e => { if (held) { drag = (e.clientX - from) / 160; if (tap && Math.abs(e.clientX - tap.x) > 7) setFocus(null); wake(); } });
    const drop = () => { held = false; drag = Math.atan2(Math.sin(drag), Math.cos(drag)); canvas.style.cursor = ""; };
    canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop);
    wake();
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); host.classList.add("no-3d"); });
  return {
    setName(v) { setName(v); if (!still) { press = 0; wake(); } },
    setColor(c) { if (!PALETTE[c] || palette === PALETTE[c]) return; palette = PALETTE[c]; if (still) { paint(1); draw(); } else { spin = 0; wake(); } },
    focus:setFocus,
    pause(v) { paused = v; aim = 0; wake(); }
  };
}
window.HeroStage = { mount };
