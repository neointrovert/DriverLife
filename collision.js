import * as THREE from 'three';
// Ikki burilgan to‘rtburchak (OBB) kesishuvi: SAT usuli. Natija: a ni itarish yo‘nalishi va chuqurligi
export function kesish(a, b) {
  let eng = null;
  for (const h of [a.h, a.h+Math.PI/2, b.h, b.h+Math.PI/2]) {
    const nx = Math.cos(h), nz = -Math.sin(h);
    const r = q => q.hx*Math.abs(Math.cos(q.h)*nx-Math.sin(q.h)*nz) + q.hz*Math.abs(Math.sin(q.h)*nx+Math.cos(q.h)*nz);
    const s = (a.x-b.x)*nx+(a.z-b.z)*nz, d = r(a)+r(b)-Math.abs(s);
    if (d<=0) return null;
    if (!eng || d<eng.d) { const t = s<0 ? -1 : 1; eng = { x:nx*t, z:nz*t, d }; }
  }
  return eng;
}
// Har tomondan kichraytirish (metr)
const KICHRAYT = .05;
export function fizikaYarat({ scene, mashina, npclar }) {
  const toza = new Map(), bor = new Set();
  let olcham = { hx:2.25, hz:.87, ox:0, y:1.63 };
  // Bino devorlarini aniq kesmalar sifatida yig‘adi
  function devor(mesh) {
    const p = mesh.geometry.attributes.position, ix = mesh.geometry.index, t = [0,1,2].map(() => new THREE.Vector3());
    for (let n=0; n<(ix ? ix.count : p.count); n+=3) {
      t.forEach((v,k) => v.fromBufferAttribute(p, ix ? ix.getX(n+k) : n+k).applyMatrix4(mesh.matrixWorld));
      const [a,b,c] = t;
      if (Math.min(a.y,b.y,c.y)>1.2 || Math.max(a.y,b.y,c.y)<.4) continue;
      if (Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))>.05) continue;
      const [u,v] = [[a,b],[b,c],[c,a]].sort((m,k) => Math.hypot(k[0].x-k[1].x,k[0].z-k[1].z)-Math.hypot(m[0].x-m[1].x,m[0].z-m[1].z))[0];
      const uz = Math.hypot(v.x-u.x, v.z-u.z);
      const kalit = [u,v].map(q => q.x.toFixed(1)+','+q.z.toFixed(1)).sort().join();
      if (uz<.2 || bor.has(kalit)) continue;
      bor.add(kalit);
      const s = { x:(u.x+v.x)/2, z:(u.z+v.z)/2, h:Math.atan2(u.z-v.z, v.x-u.x), hx:uz/2, hz:0 };
      for (let i=Math.floor(Math.min(u.x,v.x)/10); i<=Math.floor(Math.max(u.x,v.x)/10); i++)
        for (let j=Math.floor(Math.min(u.z,v.z)/10); j<=Math.floor(Math.max(u.z,v.z)/10); j++) {
          if (!toza.has(i+','+j)) toza.set(i+','+j, []);
          toza.get(i+','+j).push(s);
        }
    }
  }
  const yaqin = (p, r=1) => {
    const res = new Set();
    for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++)
      for (const s of toza.get((Math.floor(p.x/10)+i)+','+(Math.floor(p.z/10)+j)) || []) res.add(s);
    return res;
  };
  // Modelning haqiqiy o‘lchami. Kenglik kuzovdan olinadi (yon ko‘zgularsiz)
  function olcha(model) {
    model.updateMatrixWorld(true);
    const hammasi = new THREE.Box3().setFromObject(model);
    const kuzov = new THREE.Box3().setFromObject(model.getObjectByName('LTZ_Body') || model);
    const o = hammasi.getSize(new THREE.Vector3()), k = kuzov.getSize(new THREE.Vector3());
    olcham = { hx:o.x/2-KICHRAYT, hz:k.z/2-KICHRAYT, ox:(hammasi.min.x+hammasi.max.x)/2, y:o.y };
    console.log('Kolliziya o‘lchami (uzunlik, kenglik, balandlik):', o.x.toFixed(2), k.z.toFixed(2), o.y.toFixed(2));
  }
  const quti = g => { const o = (g===mashina && oy) || olcham; return { x:g.position.x+Math.cos(g.rotation.y)*o.ox, z:g.position.z-Math.sin(g.rotation.y)*o.ox, h:g.rotation.y, hx:o.hx, hz:o.hz }; };
  const oyinchiOlcham = o => { oy = o; const q = qutilar.get(mashina); if (q) { mashina.remove(q); qutilar.delete(mashina); } };
  const surish = (g,m,k=1) => { g.position.x += m.x*(m.d+.001)*k; g.position.z += m.z*(m.d+.001)*k; };
  let oxirgi = 0, oy = null;
  const yoz = m => { if (performance.now()-oxirgi>1000) { oxirgi = performance.now(); console.log('Urildi:', m); } };
  const faol = () => npclar().filter(n => n.g.visible);
  const uzoqEmas = (a,b) => a.position.distanceToSquared(b.position) < 30;   // keng faza
  // O‘yinchi mashinasi: urilsa itaradi va zarba normalini qaytaradi
  function oyinchi(eski, eskiH) {
    let zarba = null;
    for (let takror=0; takror<4; takror++) {
      let tegdi = false;
      for (const s of yaqin(mashina.position)) {
        const m = kesish(quti(mashina), s);
        if (m) { surish(mashina,m); yoz(`devor (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`); zarba = m; tegdi = true; }
      }
      for (const n of faol()) {
        const m = uzoqEmas(mashina,n.g) && kesish(quti(mashina), quti(n.g));
        if (m) { surish(mashina,m,.5); surish(n.g,m,-.5); n.v *= .3; yoz('NPC mashina'); zarba = m; tegdi = true; }
      }
      if (!tegdi) return zarba;
    }
    mashina.position.copy(eski); mashina.rotation.y = eskiH;   // siqilib qolsa orqaga qaytaradi
    return zarba;
  }
  // NPC mashinalar bir-biriga va devorga kirmaydi
  function npc() {
    const l = faol();
    l.forEach((a,i) => {
      for (const b of l.slice(i+1)) {
        const m = uzoqEmas(a.g,b.g) && kesish(quti(a.g), quti(b.g));
        if (m) { surish(a.g,m,.5); surish(b.g,m,-.5); a.v = b.v = 0; }
      }
      for (const s of yaqin(a.g.position)) { const m = kesish(quti(a.g), s); if (m) { surish(a.g,m); a.v = 0; } }
    });
  }
  // F3: yashil qutilar va yaqin devorlar
  const qutilar = new Map(), mat = new THREE.LineBasicMaterial({ color:0x00ff55, depthTest:false }), qizil = new THREE.LineBasicMaterial({ color:0xff2020, depthTest:false });
  const chiziq = new THREE.LineSegments(new THREE.BufferGeometry(), mat);
  chiziq.frustumCulled = false; chiziq.visible = false; scene.add(chiziq);
  let debug = false, vaqt = 0;
  function korsat(dt) {
    for (const g of [mashina, ...npclar().map(n => n.g)]) {
      let q = qutilar.get(g);
      const o = (g===mashina && oy) || olcham;
      if (!q) {
        q = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(o.hx*2, o.y, o.hz*2)), mat);
        q.position.set(o.ox, o.y/2, 0); g.add(q);
        const asl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry((o.hx+KICHRAYT)*2, o.y, (o.hz+KICHRAYT)*2)), qizil);
        q.add(asl); qutilar.set(g,q);
      }
      q.visible = debug;
    }
    chiziq.visible = debug;
    if (!debug || (vaqt -= dt)>0) return;
    vaqt = .5;
    const nuqta = [];
    for (const s of yaqin(mashina.position, 4)) {
      const x = Math.cos(s.h)*s.hx, z = -Math.sin(s.h)*s.hx;
      nuqta.push(new THREE.Vector3(s.x-x,.6,s.z-z), new THREE.Vector3(s.x+x,.6,s.z+z));
    }
    chiziq.geometry.dispose(); chiziq.geometry = new THREE.BufferGeometry().setFromPoints(nuqta);
  }
  return { oyinchiOlcham, olchami: () => ({ ...olcham }), devor, olcha, oyinchi, npc, korsat, almashtir: () => { debug = !debug; vaqt = 0; } };
}
