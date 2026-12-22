// 첫 화면의 온실 조향실. 모양은 모두 코드로 만든다. 고친 뒤에는 src 폴더에서 npm install, npm run build 를 실행한다.
import { Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Color, Fog, Vector3, DoubleSide, BackSide, AdditiveBlending, SphereGeometry, PlaneGeometry, TorusGeometry, CircleGeometry, IcosahedronGeometry, LatheGeometry, Vector2, CylinderGeometry, HemisphereLight, DirectionalLight, PointLight, BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry } from 'three';
import { studio } from './kit.src.js';

// 때마다의 하늘, 햇빛, 등불: 뿌린 직후(아침), 두 시간 뒤(낮), 여덟 시간 뒤(저녁)
const TIMES = [
  { top: 0x9fc4cf, mid: 0xf6d9b8, low: 0xf2b38c, sun: 0xffd7a0, power: 3.1, at: [-11, 9, 5], sky: 1.25, lamp: 0, fog: 0xe9cfb4, mix: [1, 0.55, 0.25] },
  { top: 0x86b9d6, mid: 0xdcebe2, low: 0xeadfbd, sun: 0xfff3da, power: 3.5, at: [-4, 14, 6], sky: 1.55, lamp: 0, fog: 0xd6e2d4, mix: [0.18, 1, 0.5] },
  { top: 0x2d2a52, mid: 0xb45a62, low: 0xf09a5c, sun: 0xff9a62, power: 1.7, at: [10, 5, -3], sky: 0.8, lamp: 1, fog: 0x8c5560, mix: [0.03, 0.22, 1] },
];

export function start(canvas, { colors, still = false, onLost, name = '' } = {}) {
  const S = studio(canvas, {
    still, onLost, tick, exposure: 1.02, limits: [-0.3, 0.3, -0.08, 0.2],
    view: (w, h) => w > 860 ? { fov: 36, target: [0.2, 2.75, -1.5], yaw: 0.07, pitch: 0.085, dist: 15.2, shift: [w > 1150 ? 0.15 : 0.17, 0.01] } : { fov: 41, target: [0, 2.75, -1.5], yaw: 0.05, pitch: 0.09, dist: 14.6 },
  });
  const { scene, mat, add, box, soft, cyl, ball, cone, lathe, tube, paint, halo, leaf, many, foliage, person, rnd } = S;
  const iron = mat(0xf4ead9, 0.5), brass = mat(0xc89a4a, 0.3, { metalness: 0.75 }), copper = mat(0xc8703f, 0.28, { metalness: 0.7 }), wood = mat(0x8c5a36, 0.7), dark = mat(0x5a3726, 0.7), clay = mat(0xb9663f, 0.9), clay2 = mat(0xcf8156, 0.9), soil = mat(0x4b3428, 1);
  const swap = [];   // 고른 것에 따라 자라고 사라지는 묶음

  /* 하늘과 바깥 정원 */
  const sky = new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() } }, vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform vec3 a,b,c; void main(){ vec3 k=mix(c,b,smoothstep(-.02,.12,h)); k=mix(k,a,smoothstep(.1,.62,h)); gl_FragColor=vec4(k,1.); \n#include <colorspace_fragment>\n }' });
  scene.add(new Mesh(new SphereGeometry(70, 32, 20), sky)); scene.fog = new Fog(0xffffff, 15, 62);
  const hemi = new HemisphereLight(0xffffff, 0x8a7a55, 1.3); scene.add(hemi);
  const sun = new DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -10, far: 40 }); scene.add(sun);
  const ground = add(new CircleGeometry(60, 40), 0x7d9a58, 0, -0.06, 0, scene, false); ground.rotation.x = -Math.PI / 2;
  for (const [x, z, r, c] of [[-22, -40, 13, 0x7f9f6a], [6, -46, 17, 0x8aa873], [30, -38, 13, 0x759763]]) ball(r, c, x, -r * 0.55, z, scene, 26).scale.x = 1.7;
  const lf = leaf(0.2, 0.4), blobs = [];
  for (const [x, z, k] of [[-11, -14, 1.3], [-6.5, -19, 1.1], [7.5, -17, 1.2], [12, -12, 1.5], [2.8, -23, 1], [-14, -4, 1.4], [14, -2, 1.4], [-3, -26, 1.2]]) { cyl(0.13 * k, 0.2 * k, 2.6 * k, 0x6d5240, x, 1.3 * k, z); blobs.push([x, 3.2 * k, z, 1.6 * k, 0.9], [x + 0.9 * k, 2.6 * k, z, 1.1 * k], [x - 0.9 * k, 2.7 * k, z + 0.3, 1.1 * k]); for (const b of blobs.slice(-3)) ball(b[3] * 0.72, 0x5d8147, b[0], b[1], b[2], scene, 12); }
  foliage(leaf(0.34, 0.5), blobs.map(([x, y, z, r, f]) => [x, y, z, r * 0.92, f]), 3600, [0x6f9a52, 0x84ad5e, 0x5b8a4b], scene, false);

  /* 바닥 */
  const tiles = []; for (let i = -3; i < 3; i++) for (let j = -16; j < 11; j++) tiles.push([i * 0.62 + 0.31, j * 0.62, (i + j) & 1]);
  many(new CylinderGeometry(0.42, 0.42, 0.08, 4, 1, false, Math.PI / 4), 0xffffff, tiles.length, (q, c, i) => { const [x, z, k] = tiles[i]; q.position.set(x, -0.02 + rnd() * 0.012, z); q.scale.set(1.02, 1, 1.02); c.set(k ? 0xf0e2cb : 0xb8694a).offsetHSL(0, 0, (rnd() - 0.5) * 0.06); }, scene, false);
  for (const s of [-1, 1]) {
    box(4.1, 0.05, 17, 0xa88b66, s * 3.95, -0.03, -2.2, scene, false);
    soft(0.16, 0.5, 6.6, 0xc9a27c, s * 2.05, 0.22, -6.4); soft(3.9, 0.5, 0.16, 0xc9a27c, s * 4, 0.22, -3.1); box(3.8, 0.36, 6.5, soil, s * 4, 0.2, -6.4);   // 가운데 향의 꽃밭
    box(0.3, 0.75, 17.2, 0xcb8a68, s * 6, 0.37, -2.2); soft(0.44, 0.09, 17.2, iron, s * 6, 0.78, -2.2);
  }

  /* 유리 온실 */
  const glass = new MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, roughness: 0.05, metalness: 0.1, depthWrite: false, side: DoubleSide });
  const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [-Math.cos(a) * 6, 3.4 + Math.sin(a) * 3.1]; });
  for (let i = 0; i < 9; i++) {
    const z = 6.2 - i * 2.05, r = i % 2 ? 0.035 : 0.065; tube(arc.map(([x, y]) => [x, y, z]), r, iron, scene, 40, 6);
    for (const s of [-1, 1]) { cyl(r, r, 2.7, iron, s * 6, 2.1, z, scene, 8); if (!(i % 2)) { const c = add(new TorusGeometry(0.3, 0.02, 6, 20), iron, s * 5.62, 3.3, z); c.scale.y = 1.1; } }
  }
  arc.forEach(([x, y], i) => { box(0.05, i === 6 ? 0.16 : 0.05, 16.6, iron, x, y, -2.05); });
  for (const s of [-1, 1]) for (const y of [1.6, 2.5]) box(0.035, 0.035, 16.6, iron, s * 6, y, -2.05);
  const shell = [[-6, 0.8], ...arc, [6, 0.8]], sv = [], si = []; shell.forEach(([x, y]) => sv.push(x, y, 6.2, x, y, -10.3)); for (let i = 0; i < shell.length - 1; i++) { const a = i * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(sv, 3)); sg.setIndex(si); sg.computeVertexNormals(); add(sg, glass, 0, 0, 0, scene, false);
  // 끝벽과 문
  const back = -10.25; box(4.3, 0.75, 0.28, 0xcb8a68, -3.9, 0.37, back); box(4.3, 0.75, 0.28, 0xcb8a68, 3.9, 0.37, back);
  for (let i = -5; i < 6; i++) { const x = i * 1.0; if (Math.abs(x) < 1.5) continue; const top = 3.4 + Math.sqrt(Math.max(0, 1 - (x / 6) ** 2)) * 3.1; box(0.05, top - 0.75, 0.05, iron, x, (top + 0.75) / 2, back); }
  for (const y of [1.9, 3.4, 4.6]) { const w = y > 3.5 ? 11 : 11.8; box(y === 1.9 ? 4.4 : w, 0.05, 0.05, iron, y === 1.9 ? -3.75 : 0, y, back); if (y === 1.9) box(4.4, 0.05, 0.05, iron, 3.75, y, back); }
  tube(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [-Math.cos(a) * 1.5, 2.6 + Math.sin(a) * 1.4, back]; }), 0.08, iron, scene, 30); for (const s of [-1, 1]) cyl(0.08, 0.08, 2.6, iron, s * 1.5, 1.3, back);
  for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; tube([[0, 2.6, back], [-Math.cos(a) * 1.5, 2.6 + Math.sin(a) * 1.4, back]], 0.025, iron, scene, 4); }
  for (const s of [-1, 1]) { const d = new Group(); d.position.set(s * 1.45, 0, back); d.rotation.y = s * 1.15; scene.add(d); for (const y of [0.12, 1, 2.5]) box(1.35, 0.09, 0.06, iron, -s * 0.68, y, 0, d); for (const x of [0.03, 0.68, 1.33]) box(0.07, 2.5, 0.06, iron, -s * x, 1.28, 0, d); }
  box(2.6, 0.04, 9, 0xd9c7a2, 0, -0.02, -15, scene, false);

  /* 조향대: 증류기, 큰 향수병, 작은 병들 */
  const desk = new Group(); desk.position.set(0.1, 0, 1.9); scene.add(desk);
  soft(3.9, 0.1, 1.15, 0xa66b3f, 0, 0.98, 0, desk, 0.03); for (const x of [-1.8, 1.8]) for (const z of [-0.45, 0.45]) cyl(0.05, 0.04, 0.94, dark, x, 0.47, z, desk, 10); box(3.6, 0.2, 0.9, wood, 0, 0.84, 0, desk); soft(3.5, 0.05, 0.85, wood, 0, 0.2, 0, desk);
  for (const x of [-1.2, 0, 1.2]) { soft(1.02, 0.15, 0.03, 0xb87b4b, x, 0.84, 0.46, desk, 0.01); ball(0.028, brass, x, 0.84, 0.49, desk, 8); }
  for (let i = 0; i < 6; i++) { const r = 0.1 + rnd() * 0.06; cyl(r, r * 0.95, 0.24 + rnd() * 0.18, [0x6d3b22, 0xd9c6a3, 0x7c8f62][i % 3], -1.4 + i * 0.55, 0.37, (rnd() - 0.5) * 0.4, desk, 14); }
  // 증류기
  const st = new Group(); st.position.set(-1.25, 1.03, -0.05); desk.add(st); cyl(0.24, 0.28, 0.16, 0x46342c, 0, 0.08, 0, st, 20); const fire = mat(0xff8a3a, 0.6, { emissive: 0xff6a1a, emissiveIntensity: 2 }); for (const a of [0, 0.7, -0.7]) cyl(0.045, 0.045, 0.05, fire, Math.sin(a) * 0.26, 0.08, Math.cos(a) * 0.26, st, 8).rotation.x = Math.PI / 2;
  lathe([[0.1, 0.16], [0.34, 0.2], [0.4, 0.4], [0.35, 0.6], [0.16, 0.72], [0.13, 0.8], [0.24, 0.92], [0.26, 1.04], [0.16, 1.18], [0.06, 1.25]], copper, 0, 0, 0, st, 30); add(new TorusGeometry(0.37, 0.018, 8, 36), brass, 0, 0.32, 0, st).rotation.x = Math.PI / 2; add(new TorusGeometry(0.145, 0.025, 8, 28), brass, 0, 0.78, 0, st).rotation.x = Math.PI / 2;
  tube([[0, 1.22, 0], [0.12, 1.42, 0], [0.34, 1.4, 0], [0.62, 1.02, 0.02], [0.78, 0.78, 0.03]], 0.045, copper, st, 26, 10); cyl(0.21, 0.18, 0.66, wood, 0.8, 0.44, 0.03, st, 18); for (const y of [0.24, 0.62]) add(new TorusGeometry(0.205, 0.014, 6, 28), brass, 0.8, y, 0.03, st).rotation.x = Math.PI / 2; cyl(0.17, 0.17, 0.02, 0xa9d2d4, 0.8, 0.76, 0.03, st); tube([[0.96, 0.2, 0.06], [1.06, 0.2, 0.08], [1.09, 0.13, 0.08]], 0.015, copper, st, 8);
  // 세 겹으로 담긴 큰 향수병. 층의 높이가 남은 향의 양이다.
  const clear = new MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, roughness: 0.04, metalness: 0.25, depthWrite: false });
  const flask = new Group(); flask.position.set(0.12, 1.03, 0.16); desk.add(flask); const liquid = [0, 1, 2].map(() => { const m = add(new CylinderGeometry(0.255, 0.255, 1, 36), new MeshStandardMaterial({ roughness: 0.25, emissiveIntensity: 0.3 }), 0, 0.3, 0, flask); m.userData.own = true; return m; });
  soft(0.62, 0.06, 0.62, 0xf6efe2, 0, 0.03, 0, flask, 0.03); lathe([[0, 0.07], [0.29, 0.07], [0.3, 0.1], [0.3, 0.86], [0.27, 0.95], [0.1, 1.0], [0.09, 1.09]], clear, 0, 0, 0, flask, 40).castShadow = false; cyl(0.13, 0.13, 0.16, brass, 0, 1.06, 0, flask, 24); for (const [r, y] of [[0.3, 0.1], [0.3, 0.86], [0.2, 0.975]]) add(new TorusGeometry(r, 0.012, 8, 40), 0xfffaf2, 0, y, 0, flask, false).rotation.x = Math.PI / 2; lathe([[0, 1.16], [0.15, 1.18], [0.17, 1.27], [0.12, 1.38], [0, 1.41]], 0x4a1d2a, 0, 0, 0, flask, 26);
  const tag = paint(256, 190, (g, w, h) => { g.fillStyle = '#fbf5ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a1d2a'; g.lineWidth = 4; g.strokeRect(13, 13, w - 26, h - 26); g.fillStyle = '#4a1d2a'; g.font = '400 88px Diphylleia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 4); });
  const lab = add(new CylinderGeometry(0.306, 0.306, 0.32, 24, 1, true, -0.72, 1.44), new MeshStandardMaterial({ map: tag, roughness: 0.9 }), 0, 0.5, 0, flask, false); lab.rotation.y = 0.12;
  [[1.05, 0.25, 0.09, 0.26, 0x8d4a2a], [1.27, 0.33, 0.07, 0.2, 0xd9a441], [1.45, 0.2, 0.085, 0.3, 0x5d7c56], [1.68, 0.32, 0.065, 0.18, 0xb95d6a], [1.62, -0.05, 0.1, 0.24, 0x7a4a7a], [-0.02, 0.38, 0.055, 0.14, 0xc7793f]].forEach(([x, z, r, h, c]) => { cyl(r, r, h, mat(c, 0.2, { metalness: 0.1 }), x, 1.03 + h / 2, z, desk); cyl(r * 0.45, r * 0.45, 0.06, 0xf6efe2, x, 1.06 + h, z, desk, 10); cyl(r * 0.6, r * 0.6, 0.05, 0x2f2220, x, 1.11 + h, z, desk, 10); });
  soft(0.4, 0.03, 0.28, 0xfbf5ea, 1.1, 1.045, -0.22, desk, 0.01); soft(0.32, 0.012, 0.22, 0xf0d9bd, 1.12, 1.07, -0.22, desk, 0.005).rotation.y = 0.3;
  for (let i = 0; i < 5; i++) { const b = box(0.035, 0.3, 0.004, 0xfffaf0, 0.85 + i * 0.03, 1.2, -0.38 + i * 0.012, desk); b.rotation.z = (i - 2) * 0.13; } cyl(0.06, 0.05, 0.1, 0xd9c6a3, 0.91, 1.08, -0.36, desk);

  /* 조향사와 손님 */
  const maker = person({ skin: 0xe6b592, hair: 0x3a241c, top: 0xfaf4e8, bottom: 0x4a3a35, apron: 0x7d3143, long: true }, 1.0, 0, 0.8, -0.2); const strip = box(0.03, 0.26, 0.004, 0xfffaf0, 0, -0.32, 0.05, maker.right[1]); strip.rotation.x = -0.5; maker.left[0].rotation.x = -0.5; maker.left[1].rotation.x = -0.9;
  const guest = person({ skin: 0xd9a27d, hair: 0x201a18, top: 0xd8a03f, bottom: 0x5c4a3e, skirt: 0x34504a, bag: 0x7a4a2e }, 1.05, 0, -5.4, 2.4);

  /* 약장과 선반 */
  const cab = new Group(); cab.position.set(-5.15, 0, -1.6); cab.rotation.y = 1.12; scene.add(cab);
  soft(2.7, 1.05, 0.62, 0x7f4c30, 0, 0.53, 0, cab); soft(2.84, 0.07, 0.74, 0xa66b3f, 0, 1.08, 0.02, cab); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { soft(0.34, 0.2, 0.03, 0x9c6240, -1.11 + c * 0.37, 0.2 + r * 0.235, 0.32, cab, 0.01); box(0.13, 0.055, 0.01, 0xf0e2cb, -1.11 + c * 0.37, 0.23 + r * 0.235, 0.34, cab, false); ball(0.017, brass, -1.11 + c * 0.37, 0.165 + r * 0.235, 0.345, cab, 6); }
  for (const x of [-1.33, 0, 1.33]) box(0.06, 1.75, 0.34, 0x7f4c30, x, 1.98, -0.1, cab); for (const y of [1.62, 2.12, 2.62]) box(2.66, 0.045, 0.34, 0x8c5836, 0, y, -0.1, cab); soft(2.95, 0.12, 0.48, 0x7f4c30, 0, 2.88, -0.08, cab); box(2.6, 1.8, 0.03, 0x6a3f29, 0, 1.96, -0.26, cab);
  for (const y of [1.12, 1.645, 2.145]) for (let i = 0; i < 15; i++) { const h = 0.17 + rnd() * 0.15, r = 0.05 + rnd() * 0.025, x = -1.2 + i * 0.17; if (Math.abs(x) < 0.06) continue; const c = [0x7a3c1c, 0x8d4a22, 0xc58a3c, 0x40594a, 0x6b2a38][Math.floor(rnd() * 5)]; cyl(r, r, h, mat(c, 0.2), x, y + h / 2, -0.06 + rnd() * 0.05, cab, 10); cyl(r * 0.45, r * 0.45, 0.07, 0xf0e2cb, x, y + h + 0.03, -0.04, cab, 8); }
  // 오른쪽 화분 선반
  for (const [y, d] of [[0.55, 0.9], [1.1, 0.5]]) { box(0.45, 0.05, 2.6, wood, 5.15 + (0.9 - d) * 0.6, y, -1.4); for (let i = 0; i < 5; i++) { const x = 5.12 + (0.9 - d) * 0.6, z = -2.45 + i * 0.52; cyl(0.15, 0.1, 0.24, i % 2 ? clay : clay2, x, y + 0.14, z, scene, 14); blobs.length = 0; foliage(leaf(0.09, 0.24), [[x, y + 0.36, z, 0.19]], 34, [[0x6f9a52, 0x86a86b], [0x4d7a4e, 0x5f8d55], [0x9db38a, 0x84a07c]][i % 3], scene); } } for (const z of [-2.6, -0.2]) box(0.7, 0.04, 0.05, dark, 5.25, 0.3, z);

  /* 매달린 말린 꽃과 등 */
  const bundles = []; [[2.4, -0.6], [3.3, 1.2], [1.7, -2.6], [3.1, -3.4], [-3.2, -5.5]].forEach(([x, z], i) => { const g = new Group(), top = 3.4 + Math.sqrt(1 - (x / 6) ** 2) * 3.1; g.position.set(x, top - 0.05, z); scene.add(g); bundles.push(g); cyl(0.008, 0.008, 1.15, 0x7a6148, 0, -0.57, 0, g, 4); for (let k = 0; k < 9; k++) { const a = k * 0.7, s = cyl(0.008, 0.008, 0.5, 0x8d9a5b, Math.cos(a) * 0.05, -1.4, Math.sin(a) * 0.05, g, 4); s.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); ball(0.055 + rnd() * 0.02, [0xc26b6b, 0xd8a85c, 0x9a7fae][i % 3], Math.cos(a) * 0.13, -1.68 - rnd() * 0.12, Math.sin(a) * 0.13, g, 7); } cyl(0.06, 0.06, 0.07, 0xe9d7b4, 0, -1.2, 0, g, 10); });
  const bulb = new MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xffbe6a, emissiveIntensity: 0 }), halos = [];
  [[-0.9, 3.4], [1.1, 0.2], [-0.8, -3.2], [0.9, -6.6]].forEach(([x, z]) => { const top = 6.45; cyl(0.01, 0.01, top - 4.2, 0x5a4a3c, x, (top + 4.2) / 2, z, scene, 4, false); lathe([[0.03, 0.2], [0.09, 0.17], [0.3, 0]], mat(0xb58a45, 0.35, { metalness: 0.6, side: DoubleSide }), x, 4.05, z); ball(0.1, bulb, x, 4.02, z); halos.push(halo(x, 4, z, 2.6, 0xffa95a)); });
  const l1 = new PointLight(0xffa95a, 0, 13, 1.5), l2 = new PointLight(0xffa95a, 0, 13, 1.5); l1.position.set(0.3, 3.8, 2.8); l2.position.set(0, 3.8, -5); scene.add(l1, l2);

  /* 처음 향: 왼쪽 앞 */
  const plant = (row, i) => { const g = new Group(); scene.add(g); swap.push({ g, row, i, v: 0 }); return g; };
  const pot = (x, z, r, p, c = clay) => { lathe([[r * 0.66, 0], [r * 0.95, r * 1.35], [r * 1.1, r * 1.36], [r * 1.1, r * 1.62], [r * 0.94, r * 1.62]], c, x, 0, z, p, 26); cyl(r * 0.94, r * 0.94, 0.03, soil, x, r * 1.5, z, p, 20); return r * 1.5; };
  const fruit = (geometry, c, list, n, p) => many(geometry, mat(c, 0.5), n, (q, k, i) => { const [x, y, z, r] = list[i % list.length], a = rnd() * 6.28, b = 0.7 + rnd() * 1.5; q.position.set(x + Math.sin(b) * Math.cos(a) * r * 1.02, y + Math.cos(b) * r * 0.95, z + Math.sin(b) * Math.sin(a) * r * 1.02); q.scale.setScalar(0.85 + rnd() * 0.3); k.offsetHSL(0, 0, (rnd() - 0.5) * 0.12); }, p);
  const tree = (p, x, z, h, r, y0, greens, geometry) => { cyl(0.05, 0.075, h, 0x7a5a42, x, y0 + h / 2, z, p, 10); for (const s of [-1, 1]) tube([[x, y0 + h * 0.8, z], [x + s * 0.2, y0 + h * 1.08, z + 0.05], [x + s * r * 0.5, y0 + h + r * 0.6, z]], 0.03, 0x7a5a42, p, 8); const b = [[x, y0 + h + r * 0.75, z, r], [x - r * 0.55, y0 + h + r * 0.4, z + 0.1, r * 0.72], [x + r * 0.55, y0 + h + r * 0.45, z - 0.05, r * 0.72]]; b.forEach((q) => ball(q[3] * 0.74, greens[0], q[0], q[1], q[2], p, 12)); foliage(geometry, b, Math.round(900 * r), greens, p); return b; };
  let g = plant(0, 0); const cit = leaf(0.1, 0.2);   // 베르가못
  for (const [x, z, k] of [[-3.35, 3.0, 1], [-4.9, 1.2, 1.12], [-2.75, 0.2, 0.72]]) { const y = pot(x, z, 0.38 * k, g), b = tree(g, x, z, 0.95 * k, 0.72 * k, y, [0x3f7a3c, 0x4f8c42, 0x67a04c], cit); fruit(new SphereGeometry(0.095, 14, 10), 0xd6d34a, b, 17, g); many(new SphereGeometry(0.03, 6, 5), 0xfffbef, 40, (q) => { const c = b[Math.floor(rnd() * 3)], a = rnd() * 6.28, e = rnd() * 1.7; q.position.set(c[0] + Math.sin(e) * Math.cos(a) * c[3] * 1.05, c[1] + Math.cos(e) * c[3] * 1.05, c[2] + Math.sin(e) * Math.sin(a) * c[3] * 1.05); }, g, false); }
  soft(0.7, 0.3, 0.45, 0xb98455, -2.45, 0.15, 3.9, g); for (let i = 0; i < 9; i++) ball(0.09, i % 2 ? 0xd6d34a : 0xbfca45, -2.68 + (i % 5) * 0.115, 0.32 + (i > 4 ? 0.09 : 0), 3.82 + (i % 2) * 0.13, g, 10);
  g = plant(0, 1); const pearShape = new LatheGeometry([[0, -0.12], [0.09, -0.09], [0.105, -0.02], [0.07, 0.06], [0.04, 0.12], [0, 0.14]].map(([a, b]) => new Vector2(a, b)), 14);   // 배
  for (const [x, z, k] of [[-3.5, 2.7, 1.05], [-4.9, 0.8, 1.2], [-2.8, 0, 0.75]]) { const y = pot(x, z, 0.36 * k, g, clay2), b = tree(g, x, z, 1.25 * k, 0.62 * k, y, [0x6b9a45, 0x86b255, 0x9cc266], leaf(0.17, 0.25)); fruit(pearShape, 0xe5c65a, b, 16, g); }
  for (let i = 0; i < 8; i++) { const m = add(pearShape, mat(0xe5c65a, 0.5), -2.75 + (i % 4) * 0.2, 0.42 + (i > 3 ? 0.14 : 0), 3.9 + (i % 2) * 0.12, g); m.rotation.z = (i % 3 - 1) * 0.5; } soft(1, 0.3, 0.5, 0xb98455, -2.45, 0.15, 3.95, g);
  g = plant(0, 2); const mint = [];   // 박하
  for (const [x, z, y, w] of [[-3.5, 3.1, 0.35, 2.3], [-3.7, 2.3, 0.75, 2.5], [-3.9, 1.5, 1.15, 2.7]]) { soft(w, 0.36, 0.55, 0xa9774c, x, y, z, g, 0.03); for (const s of [-1, 1]) box(0.08, y, 0.4, wood, x + s * w * 0.42, y / 2, z, g); for (let i = 0; i < 6; i++) mint.push([x - w / 2 + 0.2 + i * (w - 0.4) / 5, y + 0.32, z, 0.27, 1.25]); } foliage(leaf(0.12, 0.19, 0.15), mint, 1500, [0x4c9a62, 0x63b276, 0x83c78c], g);
  many(new CylinderGeometry(0.022, 0.03, 0.22, 7), 0xc9b2dd, 56, (q, c, i) => { const b = mint[i % 18]; q.position.set(b[0] + (rnd() - 0.5) * 0.4, b[1] + 0.32 + rnd() * 0.1, b[2] + (rnd() - 0.5) * 0.3); q.rotation.z = (rnd() - 0.5) * 0.3; }, g);

  /* 중간 향: 가운데 꽃밭과 꽃 아치 */
  for (const s of [-1, 1]) { cyl(0.04, 0.04, 2.7, iron, s * 1.75, 1.35, -3.9); cyl(0.04, 0.04, 2.7, iron, s * 1.75, 1.35, -4.6); } for (const z of [-3.9, -4.6]) tube(Array.from({ length: 11 }, (_, i) => { const a = Math.PI * i / 10; return [-Math.cos(a) * 1.75, 2.7 + Math.sin(a) * 1.15, z]; }), 0.04, iron, scene, 26);
  const archBlobs = []; for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12; archBlobs.push([-Math.cos(a) * 1.78, 2.7 + Math.sin(a) * 1.18, -4.2, 0.34]); } for (const s of [-1, 1]) for (let y = 0.5; y < 2.7; y += 0.42) archBlobs.push([s * 1.78, y, -4.2, 0.33]);
  const beds = []; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) beds.push([s * (2.75 + (i % 2) * 1.35 + rnd() * 0.3), 0.85 + (i % 2) * 0.3 + rnd() * 0.15, -3.8 - i * 0.85, 0.55 + rnd() * 0.12]);
  const bloom = (geometry, material, list, n, p, size, hue = 0.03) => many(geometry, material, n, (q, c, i) => { const [x, y, z, r] = list[i % list.length], a = rnd() * 6.28, b = Math.acos(1 - 1.35 * rnd()); q.position.set(x + Math.sin(b) * Math.cos(a) * r * 1.06, y + Math.cos(b) * r * 1.06, z + Math.sin(b) * Math.sin(a) * r * 1.06); q.rotation.order = 'YXZ'; q.rotation.set(b, Math.PI / 2 - a, rnd() * 6); q.scale.setScalar(size * (0.75 + rnd() * 0.5)); c.offsetHSL((rnd() - 0.5) * hue, 0, (rnd() - 0.5) * 0.1); }, p);
  const roseGeo = new LatheGeometry([[0, 0.02], [0.45, 0.02], [0.92, 0.3], [1, 0.62], [0.8, 0.5], [0.72, 0.72], [0.55, 0.55], [0.46, 0.8], [0.3, 0.6], [0.2, 0.78], [0, 0.6]].map(([a, b]) => new Vector2(a, b)), 9);
  g = plant(1, 0); foliage(leaf(0.14, 0.24), archBlobs, 1100, [0x3e6d3c, 0x4e8247, 0x679a55], g); foliage(leaf(0.14, 0.24), beds, 2600, [0x3e6d3c, 0x4e8247, 0x679a55], g); for (const b of beds) ball(b[3] * 0.72, 0x3a6338, b[0], b[1], b[2], g, 10);   // 장미
  bloom(roseGeo, mat(0xe0667c, 0.75, { side: DoubleSide }), archBlobs, 130, g, 0.1); bloom(roseGeo, mat(0xe9869a, 0.75, { side: DoubleSide }), beds, 210, g, 0.11);
  g = plant(1, 1); foliage(leaf(0.09, 0.2), archBlobs, 1100, [0x2f6344, 0x3f7a50, 0x55905c], g); foliage(leaf(0.1, 0.2), beds, 3200, [0x2f6344, 0x3f7a50, 0x55905c], g); for (const b of beds) ball(b[3] * 0.72, 0x2d5a3e, b[0], b[1], b[2], g, 10);   // 재스민
  const star = new Shape(); for (let i = 0; i <= 50; i++) { const a = i / 50 * Math.PI * 2, r = 0.28 + 0.72 * Math.abs(Math.cos(a * 2.5)); star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const starGeo = new ShapeGeometry(star, 2).rotateX(-Math.PI / 2);
  const white = mat(0xffffff, 0.7, { side: DoubleSide, emissive: 0x4a4636 }); bloom(starGeo, white, archBlobs, 260, g, 0.085, 0); bloom(starGeo, white, beds, 330, g, 0.09, 0);
  g = plant(1, 2); const lobes = new Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = 0.2 + 0.3 * Math.pow(Math.abs(Math.cos((a - Math.PI / 2) * 2.5)), 0.8); lobes[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.82, 0.42 + Math.sin(a) * r); } const figLeaf = new ShapeGeometry(lobes, 2).rotateX(Math.PI / 2 - 0.25), figs = [];   // 무화과
  for (const s of [-1, 1]) for (const [x, z, k] of [[2.7, -4, 1], [4.3, -5, 1.15], [3.2, -7, 1.1], [4.8, -8.4, 1]]) { cyl(0.05, 0.08, 1.7 * k, 0x9b8973, s * x, 0.9 * k, z, g, 8); figs.push([s * x, 1.9 * k, z, 0.72 * k, 1.1]); } figs.push(...archBlobs.filter((_, i) => i % 2 === 0)); foliage(figLeaf, figs, 720, [0x4f8447, 0x649a52, 0x3f7340], g); fruit(new LatheGeometry([[0, -0.1], [0.08, -0.07], [0.09, 0], [0.04, 0.09], [0, 0.12]].map(([a, b]) => new Vector2(a, b)), 12), 0x6d3f63, figs.slice(0, 8), 60, g);

  /* 남는 향: 오른쪽 앞 */
  const ringMap = paint(128, 128, (c) => { c.fillStyle = '#e3b27c'; c.fillRect(0, 0, 128, 128); for (let r = 60; r > 3; r -= 6) { c.strokeStyle = r % 12 ? '#c98a55' : '#a9623a'; c.lineWidth = 2.5; c.beginPath(); c.arc(62, 66, r, 0, 7); c.stroke(); } });
  const ringMat = new MeshStandardMaterial({ map: ringMap, roughness: 0.9 }); const bark = mat(0x8a5138, 0.95);
  g = plant(2, 0);   // 삼나무
  const log = (x, y, z, r, l, turn = 0) => { const q = new Group(); q.position.set(x, y, z); q.rotation.y = turn; g.add(q); cyl(r, r, l, bark, 0, 0, 0, q, 16).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const e = add(new CircleGeometry(r * 0.97, 20), ringMat, 0, 0, s * (l / 2 + 0.004), q); if (s < 0) e.rotation.y = Math.PI; } };
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) log(2.75 + i * 0.47 + r * 0.235, 0.24 + r * 0.41, 2.2, 0.232, 1.7); for (const [x, z, h] of [[2.55, 3.75, 0.42], [4.3, 3.6, 0.3]]) { cyl(0.3, 0.33, h, bark, x, h / 2, z, g, 18); const e = add(new CircleGeometry(0.295, 24), ringMat, x, h + 0.005, z, g); e.rotation.x = -Math.PI / 2; }
  many(leaf(0.05, 0.16, 0.6), mat(0xe0a874, 0.9, { side: DoubleSide }), 170, (q) => { const a = rnd() * 6.28, r = rnd(); q.position.set(3.4 + Math.cos(a) * r * 0.55, 0.06 + (1 - r) * 0.16, 3.75 + Math.sin(a) * r * 0.32); q.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); }, g);
  for (const [x, z, k] of [[4.9, 1, 1], [3.3, 0.4, 0.8]]) { const y = pot(x, z, 0.36 * k, g); for (let i = 0; i < 5; i++) cone((0.62 - i * 0.1) * k, 0.72 * k, i % 2 ? 0x3d6a52 : 0x47785b, x, y + (0.4 + i * 0.38) * k, z, g, 12); }
  g = plant(2, 1); const resin = new MeshStandardMaterial({ color: 0xe08a22, roughness: 0.18, emissive: 0xc65a08, emissiveIntensity: 0.55 });   // 호박
  soft(2.3, 0.5, 1.2, 0xd9cbb4, 3.6, 0.25, 2.6, g, 0.05); soft(1.5, 0.45, 0.85, 0xe5d9c4, 3.75, 0.72, 2.45, g, 0.05); for (const [x, y, z, r] of [[3.75, 1.35, 2.45, 0.46], [3.15, 1.12, 2.65, 0.22], [4.3, 1.14, 2.6, 0.25], [2.8, 0.7, 2.95, 0.26], [4.5, 0.68, 3, 0.22], [3.4, 0.62, 3.05, 0.15], [2.6, 0.14, 3.7, 0.18], [3.1, 0.12, 3.85, 0.14]]) { const m = add(new IcosahedronGeometry(r, 1), resin, x, y, z, g); m.scale.set(1.1, 0.95 + rnd() * 0.3, 0.85); m.rotation.set(rnd() * 3, rnd() * 3, 0); }
  for (let i = 0; i < 6; i++) { const x = 2.75 + i * 0.42, h = 0.4 + (i % 3) * 0.12, z = 0.75 + (i % 2) * 0.25; cyl(0.17, 0.17, h * 0.75, resin, x, 0.95 + h * 0.375, z, g); cyl(0.185, 0.185, h, clear, x, 0.95 + h / 2, z, g, 20, false); cyl(0.13, 0.13, 0.07, wood, x, 0.98 + h, z, g); } soft(2.8, 0.08, 0.8, wood, 3.8, 0.92, 0.88, g); for (const s of [-1, 1]) box(0.08, 0.9, 0.6, dark, 3.8 + s * 1.25, 0.45, 0.88, g);
  g = plant(2, 2);   // 이끼
  const rock = mat(0x857f73, 0.95), mossy = []; for (const [x, y, z, r] of [[3.1, 0.3, 3, 0.72], [4.4, 0.45, 2.3, 0.95], [3.2, 0.35, 1.5, 0.62], [2.5, 0.12, 3.8, 0.32], [4.5, 0.1, 3.75, 0.4], [5, 0.3, 0.8, 0.6]]) { const m = add(new IcosahedronGeometry(r, 1), rock, x, y, z, g); m.scale.y = 0.72; m.rotation.set(rnd(), rnd() * 6, 0); mossy.push([x, y + r * 0.12, z, r * 0.86, 0.8]); }
  mossy.forEach((b) => { ball(b[3], 0x6d8f3c, b[0], b[1] + 0.06, b[2], g, 16).scale.y = 0.76; }); foliage(leaf(0.045, 0.075), mossy.map(([x, y, z, r]) => [x, y + 0.06, z, r * 1.17, 0.78]), 5200, [0x7d9d3f, 0x94b24a, 0x65863a], g, false); many(leaf(0.16, 0.85, 0.4), mat(0x4d8a4a, 0.7, { side: DoubleSide }), 66, (q, c, i) => { const [x, y, z] = [[3.75, 0.35, 3.2], [2.7, 0.2, 2.1], [4.9, 0.6, 1.5]][i % 3], a = i * 0.29; q.position.set(x, y, z); q.rotation.order = 'YXZ'; q.rotation.set(-0.75 + rnd() * 0.3, a, 0); c.offsetHSL(0, 0, (rnd() - 0.5) * 0.12); }, g);
  tube([[4.3, 1.25, 2.4], [4.2, 1.1, 2.95], [4.1, 0.35, 3.2], [3.9, 0.06, 3.6]], 0.03, mat(0xbfdcd8, 0.1, { metalness: 0.2 }), g, 12); cyl(0.42, 0.42, 0.03, mat(0x9cc4be, 0.08, { metalness: 0.3 }), 3.8, 0.02, 3.95, g, 24);

  /* 앞에 놓인 것과 움직이는 것 */
  const can = new Group(); can.position.set(1.95, 0, 4.4); can.rotation.y = -0.6; scene.add(can); const tin = mat(0x8fa9a2, 0.4, { metalness: 0.5 }); cyl(0.17, 0.2, 0.36, tin, 0, 0.18, 0, can); tube([[0.17, 0.12, 0], [0.38, 0.3, 0], [0.5, 0.48, 0]], 0.03, tin, can, 8); cone(0.08, 0.1, tin, 0.53, 0.52, 0, can).rotation.z = 2.3; tube([[-0.18, 0.1, 0], [-0.36, 0.3, 0], [-0.1, 0.52, 0], [0.12, 0.36, 0]], 0.018, tin, can, 14);
  for (const [x, z, k] of [[-1.55, 5.2, 0.9]]) { const y = pot(x, z, 0.26 * k, scene, clay2); foliage(leaf(0.08, 0.3), [[x, y + 0.22, z, 0.28]], 70, [0x7f9d72, 0x9ab38b], scene); }
  const vine = []; for (let i = 0; i < 16; i++) { const a = Math.PI * (0.1 + i * 0.022); vine.push([-Math.cos(a) * 5.9, 3.4 + Math.sin(a) * 3.0, 6.1, 0.28]); } for (let i = 0; i < 16; i++) { const a = Math.PI * (0.83 + i * 0.011); vine.push([-Math.cos(a) * 5.9, 3.4 + Math.sin(a) * 3.0 - (i % 4 ? 0 : 0.35), 6.1, 0.26]); } foliage(leaf(0.1, 0.17), vine, 900, [0x4f8447, 0x6a9c55, 0x86b064], scene);
  const turtle = new Group(); scene.add(turtle); const shell2 = ball(0.2, 0x7a6336, 0, 0.13, 0, turtle, 14); shell2.scale.set(0.9, 0.62, 1.1); for (let i = 0; i < 7; i++) { const a = i * 1.05; const q = ball(0.055, 0xb0914e, i ? Math.cos(a) * 0.1 : 0, i ? 0.2 : 0.24, i ? Math.sin(a) * 0.12 : 0, turtle, 8); q.scale.y = 0.4; } const th = ball(0.06, 0x8f9b5b, 0, 0.13, 0.26, turtle, 10); th.scale.z = 1.3; const tl = [[-0.14, 0.13], [0.14, 0.13], [-0.14, -0.13], [0.14, -0.13]].map(([x, z]) => { const q = new Group(); q.position.set(x, 0.08, z); turtle.add(q); cyl(0.04, 0.045, 0.1, 0x8f9b5b, 0, -0.03, 0, q, 8); return q; });
  const puffs = Array.from({ length: 7 }, (_, i) => { const s = halo(0, 0, 0, 0.4, 0xfff6e8, scene, true); s.userData.t = i / 7; return s; });
  const rays = Array.from({ length: 5 }, (_, i) => { const m = new Mesh(new PlaneGeometry(0.9 + (i % 2) * 0.5, 9), new MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false, alphaMap: paint(64, 128, (c, w, h) => { const a = c.createLinearGradient(0, 0, w, 0); a.addColorStop(0, '#000'); a.addColorStop(0.5, '#fff'); a.addColorStop(1, '#000'); c.fillStyle = a; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'multiply'; const b = c.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#000'); b.addColorStop(0.3, '#fff'); b.addColorStop(1, '#000'); c.fillStyle = b; c.fillRect(0, 0, w, h); }) })); m.position.set(-3.4 + i * 1.15, 3.2, 2 - i * 1.7); m.rotation.z = 0.78; scene.add(m); return m; });
  // 향의 띠. 열매, 꽃, 나무에서 피어올라 큰 병의 입구로 흘러든다. 점으로 그리면 벌레처럼 보여서 얇은 연기처럼 그린다.
  const mouth = new Vector3(0.22, 2.3, 2.06), veil = new PlaneGeometry(1, 2, 60, 6);
  const scents = [[[-3.4, 1.5, 2.2], [-2.9, 3.0, 2.4], [-1.2, 3.1, 2.2]], [[1.7, 1.5, -3.6], [1.9, 3.5, -2.4], [0.7, 3.4, 0.4]], [[3.5, 1.7, 2.3], [3.1, 3.2, 2.5], [1.3, 3.2, 2.2]]].map((way, r) => [0, 1, 2].map((s) => {
    const m = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { t: { value: 0 }, power: { value: 0 }, tint: { value: new Color() }, seed: { value: r * 2.1 + s * 1.7 }, A: { value: new Vector3(...way[0]).add(new Vector3((s - 1) * 0.5, s * 0.12, (s - 1) * 0.35)) }, B: { value: new Vector3(...way[1]).add(new Vector3((s - 1) * 0.35, (s - 1) * 0.3, 0)) }, C: { value: new Vector3(...way[2]).add(new Vector3(0, (s - 1) * 0.22, (s - 1) * 0.15)) }, D: { value: mouth } },
      vertexShader: `uniform float t, seed; uniform vec3 A, B, C, D; varying vec2 q;
        void main() { float u = position.x + 0.5, w = 1.0 - u; q = vec2(u, position.y);
          vec3 p = w * w * w * A + 3.0 * w * w * u * B + 3.0 * w * u * u * C + u * u * u * D, d = 3.0 * w * w * (B - A) + 6.0 * w * u * (C - B) + 3.0 * u * u * (D - C);
          float sway = sin(3.1416 * u); p += sway * vec3(sin(u * 7.0 - t * 0.5 + seed) * 0.16, sin(u * 9.0 - t * 0.6 + seed * 2.0) * 0.13, cos(u * 6.0 - t * 0.45 + seed) * 0.16);
          vec3 side = normalize(cross(d, cameraPosition - p)); p += side * position.y * (0.06 + 0.36 * pow(w, 0.7)) * (0.85 + 0.25 * sin(u * 8.0 - t * 0.7 + seed));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float t, power, seed; uniform vec3 tint; varying vec2 q;
        void main() { float u = q.x, v = q.y, bend = sin(u * 6.0 - t * 0.6 + seed) * 0.35, edge = 1.0 - smoothstep(0.1, 1.0, abs(v));
          float thread = 0.5 + 0.5 * pow(0.5 + 0.5 * sin((v + bend) * 6.5 + sin(u * 10.0 - t * 0.9 + seed) * 1.1), 2.0), flow = 0.72 + 0.28 * sin(u * 11.0 - t * 1.5 + seed * 3.0);
          gl_FragColor = vec4(tint, edge * thread * flow * smoothstep(0.0, 0.3, u) * (1.0 - smoothstep(0.93, 1.0, u)) * power);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const mesh = new Mesh(veil, m); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh); return m;
  }));

  /* 고른 것과 때에 맞춰 바뀐다 */
  let pick = [0, 0, 0], when = 0; const now = { top: new Color(), mid: new Color(), low: new Color(), sun: new Color(), fog: new Color(), at: new Vector3(), power: 0, sky: 0, lamp: 0, mix: [0, 0, 0] }, want = [0, 1, 2].map(() => new Color()), c1 = new Color(), v1 = new Vector3(); let first = true;
  function tick(dt, t) {
    const T = TIMES[when], k = first ? 1 : 1 - Math.exp(-dt * 2.4), quick = first ? 1 : 1 - Math.exp(-dt * 5); first = false;
    for (const n of ['top', 'mid', 'low', 'sun', 'fog']) now[n].lerp(c1.set(T[n]), k); now.at.lerp(v1.set(...T.at), k); for (const n of ['power', 'sky', 'lamp']) now[n] += (T[n] - now[n]) * k; now.mix = now.mix.map((x, i) => x + (T.mix[i] - x) * k);
    sky.uniforms.a.value.copy(now.top); sky.uniforms.b.value.copy(now.mid); sky.uniforms.c.value.copy(now.low); scene.fog.color.copy(now.fog); sun.color.copy(now.sun); sun.position.copy(now.at); sun.intensity = now.power; hemi.intensity = now.sky; hemi.color.copy(now.top).lerp(c1.set(0xffffff), 0.55);
    bulb.emissiveIntensity = 0.15 + now.lamp * 3; halos.forEach((h) => { h.material.opacity = now.lamp * 0.5; }); l1.intensity = l2.intensity = now.lamp * 30; rays.forEach((m, i) => { m.material.opacity = (1 - now.lamp) * (0.1 + Math.sin(t * 0.4 + i) * 0.03); });
    for (const s of swap) { const goal = pick[s.row] === s.i ? 1 : 0; s.v += (goal - s.v) * quick; if (Math.abs(goal - s.v) < 0.003) s.v = goal; s.g.visible = s.v > 0.01; const e = s.v; s.g.scale.set(0.6 + 0.4 * e, Math.max(0.001, e), 0.6 + 0.4 * e); const cx = [-3.8, 0, 3.7][s.row], cz = [2, -5, 2.4][s.row]; s.g.position.set(cx * 0.4 * (1 - e), 0, cz * 0.4 * (1 - e)); }
    let y = 0.08; const sum = now.mix[0] + now.mix[1] + now.mix[2], full = 0.74 * Math.min(1, 0.4 + sum / 3); for (const r of [2, 1, 0]) { const m = liquid[r], h = Math.max(0.004, full * now.mix[r] / sum); m.scale.y = h; m.position.y = y + h / 2; y += h; m.material.color.lerp(want[r], quick); m.material.emissive.copy(m.material.color); }
    scents.forEach((list, r) => list.forEach((m) => { const u = m.uniforms; u.t.value = t; u.power.value = Math.min(0.72, now.mix[r] * (0.95 - now.lamp * 0.3)); u.tint.value.copy(liquid[r].material.color).offsetHSL(0, 0.25 * (1 - now.lamp), -0.12 * (1 - now.lamp)).lerp(c1.set(0xffffff), now.lamp * 0.3); }));
    maker.right[0].rotation.x = -1.15 - Math.sin(t * 0.7) * 0.12; maker.right[0].rotation.z = -0.15; maker.right[1].rotation.x = -1.6 - Math.sin(t * 0.7) * 0.25; maker.head.rotation.x = 0.16 + Math.sin(t * 0.7) * 0.07; maker.head.rotation.y = -0.25; maker.left[1].rotation.z = Math.sin(t * 1.3) * 0.12;
    guest.head.rotation.x = -0.15 + Math.sin(t * 0.5) * 0.08; guest.right[0].rotation.x = -0.9 + Math.sin(t * 0.5) * 0.1; guest.right[1].rotation.x = -0.5; guest.g.rotation.y = 2.4 + Math.sin(t * 0.25) * 0.25;
    bundles.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.8 + i) * 0.035; b.rotation.x = Math.cos(t * 0.6 + i) * 0.025; });
    const q = t * 0.035, tx = Math.sin(q) * 1.15 - 0.2, tz = 4.65 + Math.sin(q * 2) * 0.35, dx = Math.cos(q) * 1.15, dz = Math.cos(q * 2) * 0.7; turtle.position.set(tx, 0.02, tz); turtle.rotation.y = Math.atan2(dx, dz); tl.forEach((g, i) => { g.rotation.x = Math.sin(t * 3 + (i % 3 ? 1.6 : 0)) * 0.4; }); th.position.z = 0.26 + Math.sin(t * 0.9) * 0.02;
    puffs.forEach((s) => { const a = (s.userData.t + t * 0.13) % 1; s.position.set(-0.35 + a * 0.3 + Math.sin(a * 5) * 0.08, 1.85 + a * 1.2, 1.9); s.scale.setScalar(0.25 + a * 0.7); s.material.opacity = Math.sin(Math.PI * a) * 0.28; });
  }
  S.go([...swap.map((s) => s.g), ...bundles, turtle, ...tl, maker.g, ...maker.legs, ...maker.left, ...maker.right, maker.head, guest.g, ...guest.left, ...guest.right, guest.head]);
  return { set(list, at) { pick = list; when = at; list.forEach((n, r) => want[r].set(colors[r][n])); S.touch(); }, jump: S.jump, info: S.info };
}
