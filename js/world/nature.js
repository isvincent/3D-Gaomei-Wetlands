// 雲林莞草、樹木、鳥類、招潮蟹與彈塗魚
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, put, box, cyl, ball, pill, rod, bake, dyn, groundH, tideY, fbm, rng, clamp, walk } from './util.js';
import { SPECIES } from '../data.js';

const info = id => SPECIES.find(s => s.id === id);

function windMat(mat, uni, strength) {
  mat.onBeforeCompile = s => {
    s.uniforms.uT = uni.t; s.uniforms.uW = uni.w;
    s.vertexShader = 'uniform float uT,uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip=instanceMatrix[3].xyz; float k=max(position.y,0.);
      float gust=sin(uT*1.6+ip.x*.09+ip.z*.05)*.6+sin(uT*3.7+ip.x*.5+ip.z*.3)*.3+.7;
      transformed.x+=k*k*${strength}*uW*gust; transformed.z+=k*k*${strength}*.4*uW*gust;`);
  };
  return mat;
}

export function buildNature(W) {
  const { scene, state, Q } = W, R = rng(77);
  const uni = { t: { value: 0 }, w: { value: 0.3 } };
  W.tick.push((dt, t) => { uni.t.value = t; uni.w.value = clamp(state.wind / 14, 0.08, 1.6); });
  const dummy = new THREE.Object3D(), col = new THREE.Color();

  // ── 雲林莞草 ──
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const h = 0.7 + R() * 0.55, g = new THREE.PlaneGeometry(0.055, h, 1, 3);
    g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h; p.setX(k, p.getX(k) * (1 - y * 0.85)); p.setZ(k, y * y * 0.22); }
    g.rotateY(R() * 6.28); g.translate((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4);
    // 法線朝上，讓草叢受光柔和
    const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0);
    blades.push(g);
  }
  const tuft = mergeGeometries(blades);
  const count = Q.high ? 15000 : 5200;
  const grass = new THREE.InstancedMesh(tuft, windMat(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 }), uni, 0.28), count);
  let n = 0, guard = 0;
  while (n < count && guard++ < count * 30) {
    const near = R() < 0.6;
    const x = near ? -12 + R() * 58 : -45 + R() * 91, z = near ? -72 + R() * 66 : -230 + R() * 315;
    const dens = fbm(x * 0.05 + 3, z * 0.05 + 8) + (x - 5) * 0.003;
    if (dens < 0.5 + R() * 0.1) continue;
    if (groundH(x, z) < -0.05) continue;
    if (Math.abs(z + 40) < 9 && W.nearWalk(x, z) < 1.9) continue;
    dummy.position.set(x, groundH(x, z) - 0.05, z);
    dummy.rotation.y = R() * 6.28;
    const s = 0.75 + R() * 0.6; dummy.scale.set(s, s * (0.8 + dens * 0.5), s);
    dummy.updateMatrix(); grass.setMatrixAt(n, dummy.matrix);
    grass.setColorAt(n, col.setHSL(0.2 + R() * 0.055, 0.42 + R() * 0.15, 0.27 + R() * 0.13));
    n++;
  }
  grass.count = n; grass.receiveShadow = true; grass.frustumCulled = false; grass.layers.set(1);
  scene.add(grass);

  // ── 樹木（木麻黃與黃槿）──
  const leaf = new THREE.IcosahedronGeometry(1, 2);
  { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + fbm(p.getX(i) * 2.3 + 5, p.getY(i) * 2.3 + p.getZ(i) * 1.7) * 0.45; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } leaf.computeVertexNormals(); }
  const crown = mergeGeometries([[0, 4.3, 0, 1.7], [1.1, 3.6, 0.4, 1.2], [-1, 3.7, 0.5, 1.25], [0.2, 3.5, -1.1, 1.2], [0.1, 5.4, 0.1, 1.05]].map(([x, y, z, s]) => leaf.clone().scale(s, s * 0.85, s).translate(x, y, z)));
  const trunk = cyl(0.13, 0.24, 3.6, 7).translate(0, 1.8, 0);
  const spots = [];
  const blocked = (x, z) => (x < 97 && x > 78) || (x < 160 && z > -30 && z < 84) || (Math.abs(z - 100) < 11) || (Math.hypot(x - 124, z + 84) < 27) || (x < 106 && z > -60 && z < -26);
  for (let i = 0; spots.length < (Q.high ? 260 : 130) && i < 4000; i++) {
    const x = 98 + R() * R() * 330, z = -260 + R() * 520;
    if (!blocked(x, z) && fbm(x * 0.03, z * 0.03) > 0.42) spots.push([x, z, 0.7 + R() * 0.8]);
  }
  for (let z = -20; z < 84; z += 9) spots.push([157, z, 0.9 + R() * 0.3]);
  const crowns = new THREE.InstancedMesh(crown, windMat(new THREE.MeshStandardMaterial({ roughness: 0.9 }), uni, 0.006), spots.length);
  const trunks = new THREE.InstancedMesh(trunk, M(0x6d5a48), spots.length);
  spots.forEach(([x, z, s], i) => {
    dummy.position.set(x, 1.15, z); dummy.rotation.y = R() * 6.28; dummy.scale.set(s, s * (0.9 + R() * 0.35), s); dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix); trunks.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, col.setHSL(0.25 + R() * 0.07, 0.32, 0.2 + R() * 0.09));
  });
  crowns.castShadow = trunks.castShadow = true; crowns.receiveShadow = true;
  crowns.frustumCulled = trunks.frustumCulled = false;
  scene.add(crowns, trunks);

  // ── 飛行的鳥群 ──
  const wing = side => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, side * 0.75, 0.02, 0.02, 0, 0, -0.16, side * 0.75, 0.02, 0.02, side * 0.55, 0, -0.2, 0, 0, -0.16], 3)); g.computeVertexNormals(); return g; };
  const bodyG = ball(0.12, 8, 6).scale(0.75, 0.75, 2.4).toNonIndexed(); bodyG.deleteAttribute('uv');
  const birdG = mergeGeometries([wing(1), wing(-1), bodyG]);
  const N = Q.high ? 54 : 28, phase = new Float32Array(N);
  for (let i = 0; i < N; i++) phase[i] = R() * 6.28;
  birdG.setAttribute('aP', new THREE.InstancedBufferAttribute(phase, 1));
  const birdM = new THREE.MeshStandardMaterial({ color: 0xf2efe8, side: THREE.DoubleSide, roughness: 0.8 });
  birdM.onBeforeCompile = s => {
    s.uniforms.uT = uni.t;
    s.vertexShader = 'uniform float uT;attribute float aP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(uT*7.+aP)*.75;');
  };
  const flock = new THREE.InstancedMesh(birdG, birdM, N);
  flock.frustumCulled = false; scene.add(flock);
  const off = Array.from({ length: N }, (_, i) => [Math.floor(i / 2) * 1.7 * (i % 2 ? 1 : -1) + R(), R() * 2.4, Math.floor(i / 2) * 1.5 + R() * 1.4]);
  const fp = new THREE.Vector3(), fq = new THREE.Vector3();
  const route = (t, v, k) => v.set(-70 + Math.cos(t + k) * (75 + k * 20), 17 + Math.sin(t * 2.3 + k * 2) * 6 + k * 6, 10 + Math.sin(t + k) * (95 - k * 12));
  W.tick.push((dt, t) => {
    for (let i = 0; i < N; i++) {
      const g = i % 3 === 0 ? 1 : 0, a = t * (0.055 + g * 0.015) - off[i][2] * 0.004;
      route(a, fp, g); route(a + 0.02, fq, g);
      dummy.position.copy(fp); dummy.scale.setScalar(1); dummy.lookAt(fq);
      dummy.translateX(off[i][0] * 0.55); dummy.translateY(off[i][1]);
      dummy.updateMatrix(); flock.setMatrixAt(i, dummy.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  });

  // ── 站立的水鳥 ──
  const white = M(0xf6f4ee), black = M(0x24262a), pink = M(0xe07c86), yellow = M(0xd9a72c), brown = M(0x9a7f5f), sand = M(0xc9b08c), grey = M(0x5f5c55);
  const makeBird = {
    egret(g, neck) {
      put(g, ball(0.17), white, 0, 0.78, -0.05).scale.set(0.8, 0.85, 1.75);
      put(g, cyl(0.02, 0.09, 0.3, 7), white, 0, 0.76, -0.42, 1.35);
      for (const s of [-0.06, 0.06]) { rod(g, [s, 0, 0], [s, 0.66, 0], 0.013, black); rod(g, [s, 0.01, 0], [s, 0.01, 0.13], 0.012, black); }
      const pts = [[0, 0, 0], [0, 0.16, 0.13], [0, 0.34, 0.05], [0, 0.5, 0.1]].map(p => new THREE.Vector3(...p));
      put(neck, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.035, 7), white);
      put(neck, ball(0.055), white, 0, 0.51, 0.13).scale.z = 1.5;
      put(neck, new THREE.ConeGeometry(0.02, 0.2, 7), yellow, 0, 0.505, 0.29, Math.PI / 2);
      for (const s of [-0.045, 0.045]) put(neck, ball(0.009, 6, 5), black, s, 0.525, 0.17);
      neck.position.set(0, 0.84, 0.2);
    },
    stilt(g, neck) {
      put(g, ball(0.1), white, 0, 0.5, 0).scale.set(0.8, 0.8, 1.6);
      put(g, ball(0.095), black, 0, 0.53, -0.04).scale.set(0.95, 0.72, 1.75);
      for (const s of [-0.035, 0.035]) rod(g, [s, 0, 0], [s, 0.43, 0], 0.009, pink);
      rod(neck, [0, 0, 0], [0, 0.15, 0.05], 0.028, white); put(neck, ball(0.04), white, 0, 0.17, 0.065); put(neck, ball(0.033), black, 0, 0.19, 0.055);
      rod(neck, [0, 0.165, 0.09], [0, 0.155, 0.26], 0.006, black); neck.position.set(0, 0.55, 0.12);
    },
    plover(g, neck) {
      put(g, ball(0.075), sand, 0, 0.15, 0).scale.set(0.85, 0.85, 1.45); put(g, ball(0.07), white, 0, 0.13, 0.012).scale.set(0.85, 0.8, 1.4);
      for (const s of [-0.025, 0.025]) rod(g, [s, 0, 0], [s, 0.1, 0], 0.006, black);
      put(neck, ball(0.045), sand, 0, 0.03, 0.02); put(neck, ball(0.04), white, 0, 0.015, 0.03); rod(neck, [0, 0.025, 0.05], [0, 0.02, 0.1], 0.006, black);
      for (const s of [-0.035, 0.035]) put(neck, ball(0.007, 6, 5), black, s, 0.04, 0.045);
      neck.position.set(0, 0.2, 0.08);
    },
    curlew(g, neck) {
      put(g, ball(0.14), brown, 0, 0.45, 0).scale.set(0.8, 0.85, 1.6); put(g, ball(0.12), sand, 0, 0.41, 0.03).scale.set(0.8, 0.8, 1.5);
      for (const s of [-0.045, 0.045]) rod(g, [s, 0, 0], [s, 0.36, 0], 0.011, grey);
      rod(neck, [0, 0, 0], [0, 0.17, 0.08], 0.035, brown); put(neck, ball(0.05), brown, 0, 0.2, 0.1).scale.z = 1.2;
      const b = [[0, 0.2, 0.14], [0, 0.19, 0.26], [0, 0.13, 0.36], [0, 0.03, 0.42]].map(p => new THREE.Vector3(...p));
      put(neck, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(b), 10, 0.009, 5), black); neck.position.set(0, 0.52, 0.17);
    }
  };
  const birds = [];
  const place = (kind, x, z, s = 1) => {
    const g = new THREE.Group(), neck = dyn(new THREE.Group());
    makeBird[kind](g, neck); bake(neck); g.add(neck); bake(g);
    g.position.set(x, 0, z); g.rotation.y = R() * 6.28; g.scale.setScalar(s); scene.add(g);
    const b = { g, neck, kind, p: R() * 10, home: [x, z], tx: x, tz: z, wait: R() * 5, jump: 0, speed: kind === 'plover' ? 1.5 : 0.45 };
    birds.push(b);
    const i = info(kind);
    W.addPick(g, { r: kind === 'plover' ? 0.35 : 0.75, y: 0.45, title: i.t, sub: i.l, text: i.d, on: () => { b.jump = 1; W.sfx('bird'); } });
  };
  [[-60, -26], [-66, -20], [-57, -14], [-74, -28], [-88, -10], [-40, 12], [22, 8], [-100, -62]].forEach(([x, z]) => place('egret', x, z, 1.25));
  [[-59, -30], [-61, -29], [-70, -16], [-63, -17], [-34, -56]].forEach(([x, z]) => place('stilt', x, z, 1.35));
  [[-52, -31.5], [-54, -28], [-56, -31], [-50, -27], [-58, -22], [-30, -30], [-33, -29]].forEach(([x, z]) => place('plover', x, z, 1.5));
  [[-55, -23], [-68, -31], [-80, -24]].forEach(([x, z]) => place('curlew', x, z, 1.35));
  W.tick.push((dt, t) => {
    const wy = W.water.position.y;
    for (const b of birds) {
      const p = b.g.position;
      b.wait -= dt;
      const dx = b.tx - p.x, dz = b.tz - p.z, d = Math.hypot(dx, dz);
      if (d > 0.1) { p.x += dx / d * b.speed * dt; p.z += dz / d * b.speed * dt; const a = Math.atan2(dx, dz); b.g.rotation.y += Math.atan2(Math.sin(a - b.g.rotation.y), Math.cos(a - b.g.rotation.y)) * Math.min(1, dt * 5); }
      else if (b.wait < 0) { b.wait = 2 + Math.random() * 8; b.tx = b.home[0] + (Math.random() - 0.5) * 7; b.tz = b.home[1] + (Math.random() - 0.5) * 7; }
      const h = groundH(p.x, p.z), legs = b.kind === 'plover' ? 0.12 : 0.35;
      b.jump = Math.max(0, b.jump - dt * 0.7);
      p.y = Math.max(h, wy - legs) + Math.sin(b.jump * Math.PI) * 1.6;
      const peck = Math.max(0, Math.sin(t * 0.9 + b.p) - 0.62) * 2.6;
      b.neck.rotation.x = b.jump ? 0 : peck * (b.kind === 'egret' ? 1.5 : 1.25);
    }
  });

  // ── 招潮蟹：身體與大螯各一組實例 ──
  const crabBody = new THREE.Group(), shell = M(0x7b3b2e), shell2 = M(0xb4562f), eyeM = M(0x1b1b1b), legM = M(0xa34a32);
  put(crabBody, ball(0.09, 14, 10), shell, 0, 0.085, 0).scale.set(1.35, 0.62, 1);
  put(crabBody, ball(0.07), shell2, 0, 0.066, 0.03).scale.set(1.3, 0.5, 0.95);
  for (const s of [-1, 1]) {
    rod(crabBody, [s * 0.035, 0.12, 0.06], [s * 0.045, 0.2, 0.07], 0.006, legM); put(crabBody, ball(0.013, 8, 6), eyeM, s * 0.045, 0.205, 0.07);
    for (let k = 0; k < 4; k++) { const z = 0.05 - k * 0.037; rod(crabBody, [s * 0.1, 0.075, z], [s * 0.18, 0.11, z * 1.4], 0.009, legM, 5); rod(crabBody, [s * 0.18, 0.11, z * 1.4], [s * 0.225, 0, z * 1.8], 0.006, legM, 5); }
  }
  rod(crabBody, [-0.07, 0.07, 0.07], [-0.05, 0.05, 0.13], 0.01, shell2);
  bake(crabBody);
  const claw = new THREE.Group(), clawM = M(0xef8a3c), clawT = M(0xf8dcc0);
  rod(claw, [0, 0, 0], [0.07, 0.01, 0.05], 0.016, clawM); put(claw, ball(0.045), clawM, 0.06, 0.02, 0.09).scale.set(1.5, 0.95, 0.7);
  put(claw, new THREE.ConeGeometry(0.02, 0.15, 7), clawT, -0.02, 0.045, 0.1, 0, 0, 1.35); put(claw, new THREE.ConeGeometry(0.017, 0.14, 7), clawT, -0.02, 0.0, 0.1, 0, 0, 1.75);
  bake(claw);
  const CN = Q.high ? 70 : 40, bodyI = new THREE.InstancedMesh(crabBody.children[0].geometry, crabBody.children[0].material, CN), clawI = new THREE.InstancedMesh(claw.children[0].geometry, claw.children[0].material, CN);
  bodyI.frustumCulled = clawI.frustumCulled = false; bodyI.castShadow = true;
  bodyI.layers.set(1); clawI.layers.set(1); scene.add(bodyI, clawI);
  const holeG = new THREE.CircleGeometry(0.1, 14).rotateX(-Math.PI / 2), holes = new THREE.InstancedMesh(holeG, new THREE.MeshBasicMaterial({ color: 0x17120e }), CN);
  const pellets = new THREE.InstancedMesh(ball(0.02, 6, 5), M(0x77685a), CN * 9);
  holes.frustumCulled = pellets.frustumCulled = false; holes.layers.set(1); pellets.layers.set(1); scene.add(holes, pellets);
  const crabs = [];
  for (let i = 0; i < CN; i++) {
    let x, z;
    if (i < 18) { x = -18.6 + (R() - 0.5) * 5; z = -33.2 + (R() - 0.5) * 4.4; } else {
      const p = walk.getPointAt(0.15 + R() * 0.6), s = R() < 0.5 ? -1 : 1; x = p.x + (R() - 0.5) * 6; z = p.z + s * (2.5 + R() * 7);
    }
    const c = { x, z, y: 0, ox: 0, a: R() * 6.28, p: R() * 9, s: 1 + R() * 0.7, hide: 0, dir: R() < 0.5 ? 1 : -1 };
    c.y = groundH(x, z); crabs.push(c);
    dummy.position.set(x, c.y + 0.025, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(c.s); dummy.updateMatrix(); holes.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < 9; k++) { const a = R() * 6.28, d = 0.2 + R() * 0.45, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; dummy.position.set(px, groundH(px, pz) + 0.015, pz); dummy.scale.setScalar(0.7 + R()); dummy.updateMatrix(); pellets.setMatrixAt(i * 9 + k, dummy.matrix); }
    bodyI.setColorAt(i, col.setHSL(0.02 + R() * 0.06, 0.25, 0.75 + R() * 0.25));
  }
  const i2 = info('crab');
  crabs.slice(0, 40).forEach(c => {
    const o = new THREE.Object3D(); o.position.set(c.x, c.y, c.z); scene.add(o);
    W.addPick(o, { r: 0.32, y: 0.12, title: i2.t, sub: '雄蟹 · 模型已放大', text: i2.d, on: () => { c.hide = 3.5; W.sfx('crab'); } });
  });
  const off3 = new THREE.Object3D(); dummy.add(off3);
  W.tick.push((dt, t) => {
    const wy = W.water.position.y;
    crabs.forEach((c, i) => {
      c.hide = Math.max(0, c.hide - dt);
      const under = c.hide > 0 || wy > c.y + 0.06;
      c.d = (c.d ?? 0) + ((under ? 1 : 0) - (c.d ?? 0)) * Math.min(1, dt * 6);
      const w = Math.sin(t * 0.5 + c.p); c.ox += ((under ? 0 : w * 0.45) - c.ox) * Math.min(1, dt * 2);
      const x = c.x + Math.cos(c.a) * c.ox, z = c.z - Math.sin(c.a) * c.ox;
      dummy.position.set(x, groundH(x, z) + 0.02 - c.d * 0.35, z); dummy.rotation.set(0, c.a, 0); dummy.scale.set(c.s * c.dir, c.s, c.s); dummy.scale.x = c.s;
      dummy.updateMatrix(); bodyI.setMatrixAt(i, dummy.matrix);
      const v = Math.max(0, Math.sin(t * 2.6 + c.p * 3));
      off3.position.set(0.08, 0.08 + v * 0.05, 0.05); off3.rotation.set(-v * 1.1, -0.3 + v * 0.7, v * 0.5); off3.updateMatrix();
      off3.matrixWorld.multiplyMatrices(dummy.matrix, off3.matrix); clawI.setMatrixAt(i, off3.matrixWorld);
    });
    bodyI.instanceMatrix.needsUpdate = clawI.instanceMatrix.needsUpdate = true;
  });

  // ── 彈塗魚 ──
  const fishM = M(0x6d6a55, { roughness: 0.35 }), finM = M(0x4d6d86), sk = info('skipper');
  const fish = [[-19.8, -34.6], [-17.6, -32], [-21, -32.4], [-16.4, -34], [-26, -33], [-8, -37], [2, -34], [-34, -34]].map(([x, z], i) => {
    const g = new THREE.Group();
    put(g, pill(0.045, 0.2), fishM, 0, 0.05, 0, Math.PI / 2); put(g, ball(0.055), fishM, 0, 0.06, 0.13);
    put(g, new THREE.ConeGeometry(0.045, 0.16, 8), fishM, 0, 0.05, -0.2, -Math.PI / 2).scale.x = 0.45;
    for (const s of [-1, 1]) { put(g, ball(0.02, 8, 6), fishM, s * 0.024, 0.115, 0.14); put(g, ball(0.011, 6, 5), M(0x101010), s * 0.034, 0.12, 0.148); put(g, box(0.07, 0.008, 0.05), fishM, s * 0.06, 0.02, 0.09, 0, 0, -s * 0.4); }
    put(g, box(0.006, 0.09, 0.1), finM, 0, 0.13, 0.0);
    bake(g); g.scale.setScalar(1.5); scene.add(g);
    const f = { g, x, z, a: R() * 6.28, j: 0, next: 1 + R() * 5 };
    W.addPick(g, { r: 0.28, y: 0.08, title: sk.t, sub: '模型已放大', text: sk.d, on: () => { f.next = 0; W.sfx('crab'); } });
    return f;
  });
  W.tick.push(dt => {
    for (const f of fish) {
      f.next -= dt;
      if (f.next < 0 && f.j <= 0) { f.j = 1; f.next = 2 + Math.random() * 6; const back = Math.atan2(f.x - f.g.position.x, f.z - f.g.position.z); f.a = Math.hypot(f.x - f.g.position.x, f.z - f.g.position.z) > 1.4 && f.g.position.x ? back : f.a + (Math.random() - 0.5) * 2; f.g.position.x ||= f.x; f.g.position.z ||= f.z; }
      if (!f.g.position.x) f.g.position.set(f.x, 0, f.z);
      if (f.j > 0) { f.j -= dt * 1.9; f.g.position.x += Math.sin(f.a) * dt * 0.9; f.g.position.z += Math.cos(f.a) * dt * 0.9; }
      const p = f.g.position; p.y = groundH(p.x, p.z) + Math.max(0, Math.sin(Math.max(0, f.j) * Math.PI)) * 0.32; f.g.rotation.set(-Math.sin(Math.max(0, f.j) * 6.28) * 0.5, f.a, 0);
      f.g.visible = W.water.position.y < p.y + 0.12 || f.j > 0;
    }
  });
}
