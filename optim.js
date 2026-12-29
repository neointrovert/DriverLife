import * as THREE from 'three';
const bolaklar = [];
// Katta meshni 250 m bo‘laklarga ajratadi: ko‘rinmaganlari chizilmaydi
export function bolakla(o, scene) {
  const g = o.geometry, p = g.attributes.position, ix = g.index, map = new Map(), v = new THREE.Vector3();
  const soni = ix ? ix.count : p.count;
  for (let n=0; n<soni; n+=3) {
    const id = [0,1,2].map(k => ix ? ix.getX(n+k) : n+k);
    v.fromBufferAttribute(p, id[0]).applyMatrix4(o.matrixWorld);
    const key = Math.floor(v.x/250)+','+Math.floor(v.z/250);
    let b = map.get(key);
    if (!b) map.set(key, b = { id:[], box:new THREE.Box3() });
    for (const i of id) { b.id.push(i); b.box.expandByPoint(v.fromBufferAttribute(p, i)); }
  }
  const nom = o.name+o.parent.name;
  const limit = /Trees|Windows/.test(nom) ? 280 : /Lights|RoadPaint/.test(nom) ? 380 : 600;
  for (const b of map.values()) {
    const geo = new THREE.BufferGeometry();
    for (const k in g.attributes) geo.setAttribute(k, g.attributes[k]);
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(b.id), 1));
    geo.boundingBox = b.box; geo.boundingSphere = b.box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(geo, o.material);
    m.name = nom; m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); scene.add(m);
    const s = geo.boundingSphere.clone().applyMatrix4(o.matrixWorld);
    bolaklar.push({ m, s, limit });
  }
}
export function masofaKes(p) {
  for (const b of bolaklar) b.m.visible = Math.hypot(b.s.center.x-p.x, b.s.center.z-p.z) - b.s.radius < b.limit;
}
// Kamera bino yoki daraxt ichiga kirmasligi uchun nishonga yaqinlashtiriladi
export function kameraKes(nishon, kam, balandlik) {
  const v = new THREE.Vector3(); let t = 1;
  for (let i=1; i<=40; i++) {
    v.lerpVectors(nishon, kam, i/40);
    if (v.y < balandlik(v.x, v.z)+.4) { t = Math.max(.08, (i-2)/40); break; }
  }
  kam.lerpVectors(nishon, kam, t);
}
