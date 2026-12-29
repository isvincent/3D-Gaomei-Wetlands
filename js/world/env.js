// 天空、太陽、霧、海水與泥灘
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { M, canvasTex, groundH, tideY, fbm, lerp, clamp, smooth, rng } from './util.js';

const C = h => new THREE.Color(h);
// 依太陽仰角（度）切換的天色
const KEYS = [
  { e: -18, z: C('#040817'), h: C('#0d1730'), g: C('#000000'), s: C('#8fa9e0'), i: 0.55, a: 0.42, cl: C('#1a2440') },
  { e: -9, z: C('#0c1740'), h: C('#4b3a68'), g: C('#3a2140'), s: C('#8fa0dd'), i: 0.4, a: 0.5, cl: C('#5a3b63') },
  { e: -3, z: C('#22346e'), h: C('#d9694a'), g: C('#ff5a24'), s: C('#ff7a45'), i: 0.5, a: 0.75, cl: C('#e0564a') },
  { e: 2, z: C('#3a5b9c'), h: C('#ff9d55'), g: C('#ff7a2e'), s: C('#ff8a42'), i: 2.4, a: 0.95, cl: C('#ff8a5c') },
  { e: 11, z: C('#3d79bd'), h: C('#ffd3a0'), g: C('#ffb765'), s: C('#ffc37d'), i: 3.2, a: 1.1, cl: C('#fff0dc') },
  { e: 32, z: C('#2a6cc0'), h: C('#c5dfee'), g: C('#fff0cc'), s: C('#fff3e0'), i: 3.6, a: 1.25, cl: C('#ffffff') }
];

export function buildEnv(W) {
  const { scene, renderer, state, Q } = W;

  const U = {
    uZ: { value: C('#fff') }, uH: { value: C('#fff') }, uG: { value: C('#fff') }, uCl: { value: C('#fff') },
    uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunOn: { value: 1 }, uT: { value: 0 }, uCover: { value: 0.5 }, uNight: { value: 0 }
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `
      varying vec3 vD;uniform vec3 uZ,uH,uG,uCl,uSun;uniform float uSunOn,uT,uCover,uNight;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){
        vec3 d=normalize(vD);float h=max(d.y,0.);
        vec3 col=mix(uH,uZ,pow(smoothstep(0.,.72,h),.6));
        float s=max(dot(d,uSun),0.);
        col+=uG*(pow(s,5.)*.42*exp(-h*3.2)+pow(s,48.)*.5);
        if(d.y>.005){
          vec2 p=d.xz/(d.y+.14);
          float n=fb(p*vec2(1.1,2.1)+uT*.006);
          float c=smoothstep(.62-uCover*.3,.98-uCover*.22,n)*smoothstep(.01,.14,d.y);
          vec3 lit=uCl*(.62+.55*pow(s,3.)+.2*n);
          col=mix(col,lit,c*.8);
          if(uNight>.01){
            vec2 q=floor(d.xz/(d.y+.35)*230.);float r=h2(q);
            col+=vec3(.8,.88,1.)*step(.9975,r)*(.4+.6*sin(uT*2.+r*900.))*uNight*(1.-c)*smoothstep(.03,.3,d.y);
          }
        }
        col+=mix(vec3(1.,.55,.2),vec3(1.,.95,.85),smoothstep(.0,.35,uSun.y))*smoothstep(.99905,.99945,s)*7.*uSunOn;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  sky.onBeforeRender = () => {};
  scene.add(sky);
  scene.fog = new THREE.Fog(0xffffff, 160, 1500);

  // 反射環境光：用同一個天空材質產生
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat);
  envScene.add(envSky);
  let envRT = null, envKey = null;
  const refreshEnv = () => {
    const key = Math.round(state.elev * 1.5) + '|' + Math.round(state.cover * 4);
    if (key === envKey) return;
    envKey = key;
    const old = U.uSunOn.value; U.uSunOn.value = 0;
    const rt = pmrem.fromScene(envScene, 0, 0.1, 100);
    U.uSunOn.value = old;
    envRT?.dispose(); envRT = rt;
    scene.environment = rt.texture;
  };

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = Q.shadow;
  sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 420 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6b5a48, 0.4);
  scene.add(hemi);

  // ── 泥灘 ──
  const geo = new THREE.PlaneGeometry(368, 640, Q.high ? 230 : 130, Q.high ? 320 : 180);
  geo.rotateX(-Math.PI / 2); geo.translate(-126, 0, 0);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const dry = C('#a08d74'), wet = C('#5d5147'), green = C('#75804f'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const edge = smooth(Math.abs(z), 250, 320) + smooth(-x, 240, 310);
    const h = groundH(x, z) - edge * 2.2;
    pos.setY(i, h);
    tmp.copy(wet).lerp(dry, clamp(h * 1.3 + 0.35, 0, 1));
    if (x > -8) tmp.lerp(green, clamp((fbm(x * 0.09, z * 0.09) - 0.45) * 3, 0, 0.55));
    tmp.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const r = rng(5);
  const ripple = canvasTex(256, 256, (g, w) => {
    const img = g.createImageData(w, w);
    const H = (x, y) => {
      const a = x / w * 6.2832, b = y / w * 6.2832;
      return Math.sin(a * 9 + Math.sin(b * 3) * 1.6 + Math.sin(a * 2 + b) * 1.2) * 0.5 + Math.sin(b * 13 + a * 4) * 0.18 + Math.sin(a * 21 - b * 17) * 0.12;
    };
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1);
      img.data[i] = 128 - dx * 150 + (r() - 0.5) * 14; img.data[i + 1] = 128 - dy * 150 + (r() - 0.5) * 14; img.data[i + 2] = 240; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { linear: true, repeat: [70, 120] });
  const mud = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, normalMap: ripple, normalScale: new THREE.Vector2(0.55, 0.55) }));
  mud.receiveShadow = true;
  scene.add(mud);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), M(0x39474a, { roughness: 1 }));
  bed.position.y = -3.2; scene.add(bed);

  // ── 海水（平面鏡射）──
  const waveN = canvasTex(256, 256, (g, w) => {
    const img = g.createImageData(w, w), T = 6.2832 / w, R = rng(11);
    const ws = Array.from({ length: 26 }, () => ({ kx: Math.round((R() - 0.5) * 22), ky: Math.round((R() - 0.5) * 22), p: R() * 6.28, a: 0.3 + R() * 0.7 }));
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      let dx = 0, dy = 0;
      for (const q of ws) { const c = Math.cos((x * q.kx + y * q.ky) * T + q.p) * q.a; dx += c * q.kx; dy += c * q.ky; }
      const i = (y * w + x) * 4;
      img.data[i] = clamp(128 + dx * 1.5, 0, 255); img.data[i + 1] = clamp(128 + dy * 1.5, 0, 255); img.data[i + 2] = 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { linear: true, repeat: [1, 1] });
  const water = new Water(new THREE.PlaneGeometry(6000, 6000), {
    textureWidth: Q.reflect, textureHeight: Q.reflect, waterNormals: waveN, sunDirection: U.uSun.value,
    sunColor: 0xffffff, waterColor: 0x3b5a60, distortionScale: 1, fog: true, alpha: 0.9
  });
  water.rotation.x = -Math.PI / 2;
  // 濕地的水很淺很靜，因此提高垂直視角的反射率，讓倒影更像鏡面
  water.material.fragmentShader = water.material.fragmentShader
    .replace('0.02 + 0.98 *', '0.34 + 0.66 *')
    .replace('noise.xzy * vec3( 1.5, 1.0, 1.5 )', 'noise.xzy * vec3( uCalm, 1.0, uCalm )')
    .replace('uniform float alpha;', 'uniform float alpha; uniform float uCalm;')
    .replace('gl_FragColor = vec4( outgoingLight, alpha );', 'gl_FragColor = vec4( outgoingLight, mix( 0.62, alpha, reflectance ) );');
  water.material.uniforms.uCalm = { value: 0.3 };
  water.material.uniforms.size.value = 3.2;
  water.material.transparent = true;
  // 倒影隔一格更新一次，減輕顯示卡負擔
  const reflect = water.onBeforeRender; let wf = 0; water.onBeforeRender = (...a) => { if (a[2] !== W.camera) wf = 0; else if (wf++ % 2) return; reflect.apply(water, a); };
  scene.add(water);
  W.water = water;

  const dir = new THREE.Vector3(), mixK = (a, b, t, k) => a[k].clone().lerp(b[k], t);
  W.applyTime = () => {
    // 用當天真實的日出、日落時間換算太陽角度
    const day = state.sunset - state.sunrise, h = state.hour;
    let a = (h - state.sunrise) / day * Math.PI;
    if (h < state.sunrise || h > state.sunset) {
      const n = ((h - state.sunset + 24) % 24) / (24 - day);
      a = Math.PI + n * Math.PI;
    }
    dir.set(Math.cos(a), Math.sin(a) * 0.8, 0.22 + 0.25 * Math.max(0, Math.sin(a))).normalize();
    U.uSun.value.copy(dir);
    const e = state.elev = Math.asin(dir.y) * 57.2958;
    let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1].e) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = clamp((e - A.e) / (B.e - A.e), 0, 1);
    const grey = state.cover > 0.75 ? (state.cover - 0.75) * 2.4 : 0;
    const g = C('#8b99a3').multiplyScalar(clamp(e / 25 + 0.35, 0.08, 1));
    U.uZ.value.copy(mixK(A, B, t, 'z')).lerp(g, grey); U.uH.value.copy(mixK(A, B, t, 'h')).lerp(g, grey * 0.8);
    U.uG.value.copy(mixK(A, B, t, 'g')).multiplyScalar(1 - grey); U.uCl.value.copy(mixK(A, B, t, 'cl')).lerp(g, grey);
    U.uCover.value = state.cover; U.uSunOn.value = smooth(e, -3, 0) * (1 - grey);
    state.night = U.uNight.value = 1 - smooth(e, -7, 1.5);
    scene.fog.color.copy(U.uH.value).lerp(U.uZ.value, 0.25);
    const s = mixK(A, B, t, 's');
    sun.color.copy(s); sun.intensity = lerp(A.i, B.i, t) * (1 - grey * 0.6);
    // 太陽下山後改由月光照明
    W.lightDir = e > -2 ? dir.clone().setY(Math.max(dir.y, 0.07)).normalize() : new THREE.Vector3(0.35, 0.7, 0.3).normalize();
    hemi.color.copy(U.uZ.value).lerp(U.uH.value, 0.5); hemi.intensity = lerp(A.a, B.a, t) * 0.8;
    scene.environmentIntensity = lerp(A.a, B.a, t) * 0.62;
    water.material.uniforms.sunColor.value.copy(s).multiplyScalar(U.uSunOn.value * 1.1);
    water.material.uniforms.waterColor.value.copy(U.uH.value).multiplyScalar(0.35).lerp(C('#33545a'), 0.45);
    refreshEnv();
  };

  W.tick.push((dt, t) => {
    U.uT.value = t;
    sky.position.copy(W.camera.position);
    water.position.y += (tideY(state.tide) - water.position.y) * Math.min(1, dt * 2.5);
    water.material.uniforms.time.value += dt * (0.12 + state.wind * 0.018);
    water.material.uniforms.uCalm.value = 0.1 + state.wind * 0.022 + state.tide * 0.18;
    const c = W.controls.target;
    sun.target.position.set(c.x, 0, c.z);
    sun.position.copy(sun.target.position).addScaledVector(W.lightDir, 200);
  });

  // ── 分區圖層 ──
  const zones = new THREE.Group();
  const slab = (x0, x1, color) => {
    for (const [z0, z1] of [[-240, -46], [-34, 90]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false }));
      m.position.set((x0 + x1) / 2, 1.3, (z0 + z1) / 2); m.renderOrder = 3; m.layers.set(1); zones.add(m);
    }
  };
  slab(6, 46, 0x35b050); slab(-6, 6, 0xa347e0); slab(-240, -6, 0xffd21f);
  zones.visible = false; scene.add(zones); W.zones = zones;
}
