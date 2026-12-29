// 淨灘體驗區：使用 Rapier 物理引擎，物品可以拖曳、碰撞並投入回收箱
import * as THREE from 'three';
import { M, put, box, cyl, ball, rod, bake, dyn, FONT, canvasTex, rng } from './util.js';

const CX = 106, CZ = 34, Y = 1.24;

export async function buildClean(W) {
  const { scene } = W;
  const R = (await import('../../vendor/rapier/rapier.mjs')).default;
  await R.init();
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  const root = new THREE.Group(); scene.add(root);
  // 沙坑與圍邊
  put(root, box(15, 0.05, 9), M(0xd8c49a, { roughness: 1 }), CX, Y, CZ).castShadow = false;
  for (const [w, d, x, z] of [[15.4, 0.25, 0, -4.6], [15.4, 0.25, 0, 4.6], [0.25, 9.4, -7.6, 0], [0.25, 9.4, 7.6, 0]]) { put(root, box(w, 0.34, d), M(0x8a6a4c), CX + x, Y + 0.17, CZ + z); world.createCollider(R.ColliderDesc.cuboid(w / 2, 1.6, d / 2).setTranslation(CX + x, Y + 1.6, CZ + z)); }
  world.createCollider(R.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(CX, Y - 0.475, CZ).setFriction(0.9));
  // 回收箱（中空，可投入）
  const bx = CX + 4.6, bz = CZ, bin = new THREE.Group(); bin.position.set(bx, Y, bz); root.add(bin);
  for (const [w, h, d, x, y, z] of [[2.4, 0.1, 2.4, 0, 0.05, 0], [0.1, 1.05, 2.4, -1.15, 0.55, 0], [0.1, 1.05, 2.4, 1.15, 0.55, 0], [2.4, 1.05, 0.1, 0, 0.55, -1.15], [2.4, 1.05, 0.1, 0, 0.55, 1.15]]) { put(bin, box(w, h, d), M(0x1f6fc0, { roughness: 0.5 }), x, y, z); world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(bx + x, Y + y, bz + z)); }
  const lab = canvasTex(256, 100, (g, w, h) => { g.fillStyle = '#1f6fc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `900 58px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♻ 回收', w / 2, h / 2 + 4); });
  put(bin, new THREE.PlaneGeometry(1.9, 0.74), new THREE.MeshStandardMaterial({ map: lab }), -1.21, 0.58, 0, 0, -Math.PI / 2); put(bin, new THREE.PlaneGeometry(1.9, 0.74), new THREE.MeshStandardMaterial({ map: lab }), 0, 0.58, -1.21, 0, Math.PI);
  bake(root);

  const KIND = {
    bottle: ['寶特瓶', g => { put(g, cyl(0.1, 0.1, 0.34, 14), M(0x9fd3e6, { roughness: 0.1, transparent: true, opacity: 0.65 })); put(g, cyl(0.035, 0.09, 0.12, 12), M(0x9fd3e6, { roughness: 0.1, transparent: true, opacity: 0.65 }), 0, 0.22, 0); put(g, cyl(0.042, 0.042, 0.05, 12), M(0x2a6fc0), 0, 0.3, 0); put(g, cyl(0.102, 0.102, 0.12, 14), M(0xd6402a)); }, () => R.ColliderDesc.cylinder(0.24, 0.1), 0.6],
    foam: ['保麗龍浮球', g => { put(g, ball(0.3, 18, 12), M(0xf2efe6)); put(g, new THREE.TorusGeometry(0.3, 0.02, 6, 24), M(0x3a6b4a), 0, 0, 0, Math.PI / 2); }, () => R.ColliderDesc.ball(0.3).setRestitution(0.5), 0.12],
    can: ['鐵鋁罐', g => { put(g, cyl(0.09, 0.09, 0.26, 16), M(0xd9442e, { roughness: 0.25, metalness: 0.5 })); put(g, cyl(0.078, 0.078, 0.28, 16), M(0xc4c8ca, { roughness: 0.25, metalness: 0.7 })); }, () => R.ColliderDesc.cylinder(0.14, 0.09), 0.7],
    box: ['廢棄木箱', g => { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { put(g, box(0.62, 0.11, 0.03), M(0xa8814f), 0, -0.21 + i * 0.14, s * 0.3); put(g, box(0.03, 0.11, 0.62), M(0x96703f), s * 0.3, -0.21 + i * 0.14, 0); } put(g, box(0.6, 0.03, 0.6), M(0x8a6638), 0, -0.26, 0); }, () => R.ColliderDesc.cuboid(0.31, 0.28, 0.31), 1.2],
    net: ['廢漁網', g => { for (let i = 0; i < 9; i++) put(g, new THREE.TorusGeometry(0.2 + (i % 3) * 0.05, 0.022, 5, 18), M(i % 2 ? 0x2f8f7a : 0x3a78a8), 0, (i - 4) * 0.012, 0, Math.PI / 2 + Math.sin(i * 2) * 0.35, Math.cos(i * 3) * 0.35, i); }, () => R.ColliderDesc.cylinder(0.09, 0.27), 0.7],
    slipper: ['拖鞋', g => { put(g, box(0.15, 0.045, 0.4), M(0x2c5ea8)); put(g, new THREE.TorusGeometry(0.075, 0.016, 6, 14, Math.PI), M(0xf0f0f0), 0, 0.02, 0.05); }, () => R.ColliderDesc.cuboid(0.08, 0.03, 0.2), 0.8],
    cone: ['三角錐', g => { put(g, box(0.5, 0.05, 0.5), M(0xe8562c), 0, -0.36, 0); put(g, cyl(0.04, 0.2, 0.7, 18), M(0xe8562c)); put(g, cyl(0.098, 0.137, 0.17, 18), M(0xffffff), 0, 0.03, 0); }, () => R.ColliderDesc.cone(0.38, 0.24), 0.8]
  };
  const items = [], rnd = rng(3);
  const add = (kind, x, z, trash = true) => {
    const [name, make, col, dens] = KIND[kind], g = new THREE.Group(); make(g); bake(g); scene.add(g);
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, Y + 1, z).setLinearDamping(0.35).setAngularDamping(0.9).setCanSleep(true));
    world.createCollider(col().setDensity(dens * 400).setFriction(0.8), body);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit);
    const it = { g, body, name, trash, home: [x, z], done: false }; hit.userData.item = it; items.push(it); W.dragHits.push(hit); return it;
  };
  ['bottle', 'foam', 'can', 'net', 'slipper', 'bottle', 'box', 'foam', 'can', 'bottle'].forEach((k, i) => add(k, CX - 6 + (i % 5) * 1.7 + rnd() * 0.5, CZ - 2.4 + Math.floor(i / 5) * 4 + rnd() * 0.9));
  add('cone', CX + 1.6, CZ - 3.4, false); add('cone', CX + 1.6, CZ + 3.4, false); add('cone', CX - 6.6, CZ, false);
  const total = items.filter(i => i.trash).length; W.cleanCount = [0, total];
  W.resetClean = () => { for (const i of items) { i.done = false; i.g.visible = true; i.body.setEnabled(true); i.body.setTranslation({ x: i.home[0], y: Y + 1.4, z: i.home[1] }, true); i.body.setLinvel({ x: 0, y: 0, z: 0 }, true); i.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); } W.cleanCount = [0, total]; };

  // 拖曳：把物品拉向指標所在的水平面
  let held = null; const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(Y + 1.75)), to = new THREE.Vector3();
  W.dragStart = it => { held = it; it.body.wakeUp(); to.copy(it.g.position); W.sfx('tap'); W.toast(`拿起：${it.name}`); };
  W.dragMove = ray => { if (held && ray.intersectPlane(plane, to)) { to.x = Math.max(CX - 7, Math.min(CX + 7, to.x)); to.z = Math.max(CZ - 4, Math.min(CZ + 4, to.z)); } };
  W.dragEnd = () => { held = null; };

  let acc = 0; const near = new THREE.Vector3(CX, 0, CZ);
  W.tick.push(dt => {
    if (W.camera.position.distanceTo(near) > 90) return;
    if (held) { const p = held.body.translation(), k = 9, y = Y + 1.75; held.body.setLinvel({ x: (to.x - p.x) * k, y: (y - p.y) * k, z: (to.z - p.z) * k }, true); }
    acc = Math.min(acc + dt, 0.1); while (acc >= 1 / 60) { world.step(); acc -= 1 / 60; }
    for (const i of items) {
      if (i.done) continue; const p = i.body.translation(), r = i.body.rotation(); i.g.position.set(p.x, p.y, p.z); i.g.quaternion.set(r.x, r.y, r.z, r.w);
      if (p.y < -5) i.body.setTranslation({ x: i.home[0], y: Y + 2, z: i.home[1] }, true);
      if (i !== held && i.trash && Math.abs(p.x - bx) < 1.1 && Math.abs(p.z - bz) < 1.1 && p.y < Y + 0.95) {
        i.done = true; W.cleanCount[0]++; W.sfx('good'); W.toast(`${i.name} 已回收（${W.cleanCount[0]}／${total}）`);
        gsap.to(i.g.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.45, delay: 0.35, onComplete: () => { i.g.visible = false; i.g.scale.setScalar(1); i.body.setEnabled(false); } });
        if (W.cleanCount[0] === total) setTimeout(() => { W.sfx('win'); W.toast('淨灘完成！謝謝您讓濕地更乾淨。'); }, 700);
      }
    }
  });
}
