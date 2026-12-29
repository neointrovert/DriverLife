import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptSimplifier } from 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_simplifier.module.js';

// NPC ranglari: 12 ta mashinaga 12 ta rang, qora faqat bitta
const RANGLAR = ['#FFFFFF','#D32F2F','#1976D2','#388E3C','#FBC02D','#FF7043','#00838F','#E8E8E8','#7B1FA2','#C0C0C0','#FFFFFF','#000000'];

// cobalt.glb bir marta yuklanadi: yengillashtirilgan andoza tayyorlab, undan nusxa olinadi
export async function npcAndoza(model, renderer) {
  await MeshoptSimplifier.ready;
  const andoza = model.clone(true), ortiqcha = [], meshlar = [];
  andoza.traverse(o => {
    if (/Interior|Steering/.test(o.name)) ortiqcha.push(o);
    else if (o.isMesh) meshlar.push(o);
  });
  ortiqcha.forEach(o => o.removeFromParent());
  for (const o of meshlar) {
    const g = o.geometry, p = g.attributes.position;
    if (!g.index || p.isInterleavedBufferAttribute) continue;
    const maqsad = Math.floor(g.index.count*.15/3)*3;
    const [ix] = MeshoptSimplifier.simplify(new Uint32Array(g.index.array), new Float32Array(p.array), 3, maqsad, .004);
    const yangi = new THREE.BufferGeometry();
    for (const k in g.attributes) yangi.setAttribute(k, g.attributes[k]);
    yangi.setIndex(new THREE.BufferAttribute(ix, 1));
    o.geometry = yangi;
  }
  // Kuzov materialini aniqlash; nomlar konsolga chiqadi
  const hamma = meshlar.flatMap(o => [o.material].flat());
  console.log('Materiallar:', [...new Set(hamma.map(m => m.name))].join(', '));
  let kuzov = new Set(hamma.filter(m => /paint|body/i.test(m.name)));
  if (!kuzov.size) kuzov = new Set([meshlar.sort((a,b) => b.geometry.index.count-a.geometry.index.count)[0].material]);
  let navbat = 0;
  const muhit = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  return () => {
    console.log('NPC color:', RANGLAR[navbat % RANGLAR.length]);
    const nusxa = andoza.clone(true), rang = RANGLAR[navbat++ % RANGLAR.length], yangi = new Map();
    nusxa.traverse(o => {
      if (!o.isMesh || !kuzov.has(o.material)) return;
      if (!yangi.has(o.material)) { // Toza material: eski tekstura, clearcoat va metalllik rangni buzmaydi
        yangi.set(o.material, new THREE.MeshStandardMaterial({ name:o.material.name, color:new THREE.Color(rang), metalness:.4, roughness:.5, envMap:muhit, side:o.material.side })); }
      o.material = yangi.get(o.material);
    });
    return nusxa;
  };
}
