import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptSimplifier } from 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_simplifier.module.js';
import { raqamMat, raqamSora } from './raqam.js';

// Koordinatalarni o‘zgartirsa bo‘ladi (eng yaqin bo‘sh yo‘l chetiga suriladi)
const SALONLAR = [[150,-150],[-1800,200],[700,1800]];
const TUNINGLAR = [[-400,300],[900,-700],[-1200,1100],[1800,600]];
const MASHINALAR = {
  cobalt:{ nom:'Chevrolet Cobalt', narx:120e6, tavsif:'Ishonchli va tejamkor', tez:180, tezl:1, rul:.55, sarf:1, bagaj:'545 l' },
  gentra:{ nom:'Chevrolet Gentra', narx:180e6, tavsif:'Oila uchun qulay', tez:200, tezl:1.2, rul:.58, sarf:1.1, bagaj:'405 l', uz:4.52 },
  malibu:{ nom:'Chevrolet Malibu', narx:250e6, tavsif:'Premium sedan', tez:240, tezl:1.55, rul:.62, sarf:1.25, bagaj:'445 l', uz:4.93 }
};
const RANG = ['#ffffff','#111111','#c0c4c8','#6b6f73','#d32f2f','#1976d2','#388e3c','#fbc02d','#ff7043','#7b1fa2','#00838f','#5d4037'];
const DISK = { kumush:'#d8dde2', qora:'#151515', oltin:'#d4a017', qizil:'#c62828' };
const BEZAK = { spoyler:['Spoyler',200000], xenon:['Xenon chiroq',150000], led:['LED chiroq',120000], chiziq:['Chiziqlar',80000] };
const NARX = { rang:50000, disk:100000 };
const so = n => Math.round(n).toLocaleString('ru-RU')+' so‘m';
const V = (x,y,z) => new THREE.Vector3(x,y,z);

export async function dokonYarat(x) {
  const { scene, mashina, cobaltModel, cobaltG, gildiraklar, cob, fiz, stat, xabar, katak, yol, balandlik, renderer } = x;
  const muhit = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  let s = { bor:['cobalt'], hozir:'cobalt', tun:{} };
  try { s = { ...s, ...JSON.parse(localStorage.getItem('tsim_garaj')) }; } catch {}
  const saqla = () => { try { localStorage.setItem('tsim_garaj', JSON.stringify(s)); localStorage.setItem('tsim', JSON.stringify(stat)); } catch {} };

  // Bo‘yoq materiallarini bitta toza materialga almashtiradi
  function boyoq(g) {
    let m;
    g.traverse(o => {
      if (!o.isMesh || !/paint$|^primary|LTZ_Paint/i.test(o.material.name)) return;
      m ||= new THREE.MeshStandardMaterial({ name:'paint', color:o.material.color, metalness:.4, roughness:.45, envMap:muhit, side:2 });
      o.material = m;
    });
    return m;
  }
  await MeshoptSimplifier.ready;
  // Ko‘rgazma va preview uchun yengil nusxa
  function yengil(g) {
    const k = g.clone(true);
    k.traverse(o => {
      const geo = o.geometry, p = geo?.attributes.position;
      if (!o.isMesh || !geo.index || p.isInterleavedBufferAttribute || geo.index.count<900) return;
      const [ix] = MeshoptSimplifier.simplify(new Uint32Array(geo.index.array), new Float32Array(p.array), 3, Math.floor(geo.index.count*.1/3)*3, .005);
      o.geometry = new THREE.BufferGeometry();
      for (const n in geo.attributes) o.geometry.setAttribute(n, geo.attributes[n]);
      o.geometry.setIndex(new THREE.BufferAttribute(ix,1));
    });
    return k;
  }
  // Har bir mashina: g (ko‘rinish), g‘ildiraklar, chiroq joylari, bezaklar. Hammasi koordinata boshida o‘lchanadi
  function jihozla(id, g, gild, joylar) {
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g, true), o = b.getSize(V()), nur = new THREE.Raycaster();
    const yuza = (bosh, yon) => { nur.set(bosh, yon); return nur.intersectObject(g, true)[0]?.point; };
    const rang = c => new THREE.MeshStandardMaterial({ color:c, metalness:.3, roughness:.4, envMap:muhit });
    const quti = (ota,w,h,d,m,p) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), m); q.position.copy(p); ota.add(q); };
    const bz = { spoyler:new THREE.Group(), led:new THREE.Group(), chiziq:new THREE.Group() };
    const orqaY = yuza(V(b.min.x+.3,5,0), V(0,-1,0))?.y ?? o.y*.65;
    quti(bz.spoyler,.28,.05,o.z*.8,rang('#111'),V(b.min.x+.25,orqaY+.17,0));
    for (const z of [-.5,.5]) quti(bz.spoyler,.08,.16,.06,rang('#111'),V(b.min.x+.3,orqaY+.08,z));
    for (const z of [-.55,.55]) { const p = yuza(V(5,.55,z), V(-1,0,0)); if (p) quti(bz.led,.03,.035,.3,new THREE.MeshBasicMaterial({color:'#dff6ff'}),p); }
    for (let i=0; i<14; i++) for (const z of [-.18,.18]) {   // kapot chiziqlari
      const p = yuza(V(b.max.x-.25-i*.09,5,z), V(0,-1,0));
      if (p) quti(bz.chiziq,.095,.012,.12,rang('#d32f2f'),p);
    }
    for (const q of Object.values(bz)) { q.visible = false; g.add(q); }
    const disk = rang(DISK.kumush);
    const disklar = gild.map(({p}) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(.19,.028,6,20), disk);
      t.position.z = Math.sign(p.position.z)*.13; t.visible = false; p.add(t); return t;
    });
    let plate = null;
    if (id!=='cobalt') for (const t of [1,-1]) {
      const p = yuza(V(t*5,.6,0), V(-t,0,0)); if (!p) continue;
      plate = new THREE.Mesh(new THREE.PlaneGeometry(.52,.115), raqamMat());
      plate.position.copy(p).x += t*.02; plate.rotation.y = t*Math.PI/2; g.add(plate);
    }
    Object.assign(MASHINALAR[id], { g, gild, joylar, bz, disk, disklar, paint:boyoq(g),
      olcham:{ hx:o.x/2-.05, hz:o.z*.45-.02, ox:0, y:o.y } });
    MASHINALAR[id].asl = MASHINALAR[id].paint?.color.getHex();
  }
  jihozla('cobalt', cobaltG, [...gildiraklar], cob.joylar(cobaltModel, .66, .84));
  Object.assign(MASHINALAR.cobalt.olcham, fiz.olchami());

  // Malibu va Gentra: yuklanmasa o‘yin davom etadi
  for (const id of ['gentra','malibu']) {
    try {
      const model = (await new GLTFLoader().loadAsync(`assets/${id}.glb`)).scene;
      const g = new THREE.Group(), ic = new THREE.Group(), tash = new THREE.Group();
      ic.add(model); tash.add(ic); g.add(tash); g.updateMatrixWorld(true);
      const markaz = re => { const b = new THREE.Box3(); model.traverse(o => re.test(o.name) && b.expandByObject(o)); return b.getCenter(V()); };
      const f = id==='malibu' ? markaz(/^Wheel_LF_\d/).sub(markaz(/^Wheel_LB_\d/)) : markaz(/^bumper_f$/).sub(markaz(/^bumper_r$/));
      ic.rotation.y = -Math.atan2(-f.z, f.x); g.updateMatrixWorld(true);
      let b = new THREE.Box3().setFromObject(tash, true);
      tash.scale.setScalar(MASHINALAR[id].uz/(b.max.x-b.min.x)); g.updateMatrixWorld(true);
      b = new THREE.Box3().setFromObject(tash, true);
      const c = b.getCenter(V()); tash.position.set(-c.x, -b.min.y, -c.z); g.updateMatrixWorld(true);
      const nomlar = [];
      model.traverse(o => /^(Wheel_(LF|RF|LB|RB)_\d+|wheel_rf_dummy\d*)$/.test(o.name) && nomlar.push(o));
      const gild = nomlar.map(o => {
        const p = new THREE.Group(); p.position.copy(new THREE.Box3().setFromObject(o,true).getCenter(V()));
        g.add(p); p.attach(o); p.rotation.order = 'YZX'; return { p, old:p.position.x>0 };
      });
      jihozla(id, g, gild, cob.joylar(g, .72, .9));
    } catch (e) { console.error(`${id}.glb yuklanmadi:`, e); delete MASHINALAR[id]; }
  }
  for (const m of Object.values(MASHINALAR)) m.mini = yengil(m.g);

  // Mashinaning saqlangan tuningini qo‘llaydi
  function qolla(id) {
    const m = MASHINALAR[id], t = s.tun[id] ||= { bor:{}, on:{} };
    m.paint?.color.set(t.rang ?? m.asl);
    m.disk.color.set(DISK[t.disk] || DISK.kumush);
    m.disklar.forEach(d => d.visible = !!t.disk);
    for (const k in m.bz) m.bz[k].visible = !!t.on[k];
    cob.xenon = !!t.on.xenon;
  }
  // Faol mashinani almashtirish
  function almashtir(id) {
    const m = MASHINALAR[id];
    for (const k in MASHINALAR) mashina.remove(MASHINALAR[k].g);
    mashina.add(m.g); gildiraklar.splice(0, gildiraklar.length, ...m.gild);
    cob.qoy(m.joylar); cob.sarf = m.sarf; fiz.oyinchiOlcham(m.olcham);
    s.hozir = id; qolla(id);
  }
  almashtir(MASHINALAR[s.hozir] ? s.hozir : 'cobalt');

  // ---------- Xaritadagi binolar ----------
  const bosh = (x,z) => [-6,0,6].every(a => [-6,0,6].every(b => katak(x+a,z+b)===0 && balandlik(x+a,z+b)<1));
  function joy([ax,az]) {
    for (let r=0; r<700; r+=4) for (let a=0; a<6.28; a+=4/(r+4)) {
      const x = ax+r*Math.cos(a), z = az+r*Math.sin(a);
      if (bosh(x,z) && [[10,0],[-10,0],[0,10],[0,-10]].some(([a,b]) => yol(katak(x+a,z+b)))) return V(x,0,z);
    }
  }
  const joylar = [], korgazma = [];
  for (const [tur, royxat] of [['salon',SALONLAR], ['tuning',TUNINGLAR]]) royxat.forEach((k,i) => {
    const p = joy(k); if (!p) return;
    const g = new THREE.Group(); g.position.copy(p); scene.add(g);
    const salon = tur==='salon', rang = salon ? 0x35b6ff : 0xc04dff, katta = salon && !i ? 1.3 : 1;
    const bino = new THREE.Mesh(new THREE.BoxGeometry(11*katta,4.5*katta,4), new THREE.MeshBasicMaterial({ color:rang, transparent:true, opacity:salon?.3:.85 }));
    bino.position.set(0,2.25*katta,-4); g.add(bino);
    const c = document.createElement('canvas'); c.width = 320; c.height = 80;
    const d = c.getContext('2d'); d.fillStyle = '#101820'; d.fillRect(0,0,320,80); d.fillStyle = '#ffd21f'; d.font = 'bold 48px sans-serif'; d.textAlign = 'center'; d.fillText(salon?'AVTOSALON':'TUNING',160,56);
    const yozuv = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), fog:false })); yozuv.scale.set(9,2.25,1); yozuv.position.set(0,7*katta,-4); g.add(yozuv);
    const nur = new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,60,8,1,true), new THREE.MeshBasicMaterial({ color:rang, transparent:true, opacity:.3, depthWrite:false, fog:false }));
    nur.position.set(0,38,-4); g.add(nur);
    if (salon) Object.values(MASHINALAR).forEach((m,n) => {
      const e = m.mini.clone(true); e.position.set((n-1)*5, .05, 1); g.add(e); korgazma.push(e);
    });
    joylar.push({ tur, p });
  });

  // ---------- Menyular ----------
  let oyna, pr, prSahna = [], tur;
  const yop = () => { oyna?.remove(); oyna = null; pr?.dispose(); pr = null; };
  function och(t) {
    yop(); tur = t; document.exitPointerLock();
    oyna = document.createElement('div'); oyna.id = 'dokon';
    oyna.style.cssText = 'position:fixed;inset:0;z-index:15;display:grid;place-items:center;background:#0008;backdrop-filter:blur(6px)';
    const id = s.hozir, tn = s.tun[id];
    const tugma = (a,matn,uslub='') => `<button data-a="${a}" style="margin:3px;padding:7px;cursor:pointer;${uslub}">${matn}</button>`;
    let h;
    if (t==='salon') h = `<canvas width="600" height="150"></canvas><div style="display:flex">${Object.entries(MASHINALAR).map(([k,m]) => `<div style="width:200px"><b>${m.nom}</b><br>${so(m.narx)}<br>${m.tavsif}<br><small>${m.tez} km/soat, ${(8*m.sarf).toFixed(1)} l/100 km, bagaj ${m.bagaj}</small><br>${tugma('ol:'+k, s.bor.includes(k)?'Tanlash':'Sotib olish')}</div>`).join('')}</div>`;
    else h = `<h3>Tuning: ${MASHINALAR[id].nom}</h3><b>Rang (${so(NARX.rang)})</b><br>${RANG.map(r => tugma('rang:'+r,'',`width:30px;height:30px;background:${r}`)).join('')}
<br><b>Disk rangi (${so(NARX.disk)})</b><br>${Object.keys(DISK).map(k => tugma('disk:'+k,k)).join('')}
<br><b>Aksessuarlar</b><br>${Object.entries(BEZAK).filter(([k]) => !tn.bor[k]).map(([k,[n,p]]) => tugma('bz:'+k, `${n} — ${so(p)}`)).join('')}${tugma('raqam','Davlat raqami')}
<br><b>Sotib olinganlar</b><br>${Object.keys(tn.bor).map(k => tugma('bz:'+k, `${BEZAK[k][0]}: ${tn.on[k]?'o‘chirish':'o‘rnatish'}`)).join('') || 'Hozircha yo‘q'}`;
    oyna.innerHTML = `<div style="text-align:center;max-width:620px;max-height:90vh;overflow:auto;padding:14px;border-radius:16px;border:1px solid #fff4;background:#0b4f5ce6">${h}<p>Balans: ${so(stat.pul)}</p>${tugma('yop','Yopish')}</div>`;
    document.body.append(oyna);
    oyna.onclick = e => e.target.dataset.a && amal(...e.target.dataset.a.split(':'));
    if (t!=='salon') return;
    pr = new THREE.WebGLRenderer({ canvas:oyna.querySelector('canvas'), alpha:true, antialias:true }); pr.setScissorTest(true);
    prSahna = Object.values(MASHINALAR).map(m => {
      const sc = new THREE.Scene(), g = m.mini.clone(true); sc.add(g, new THREE.HemisphereLight(0xffffff,0x445566,3)); return { sc, g };
    });
  }
  const tolov = n => { if (stat.pul<n) { xabar(`Mablag‘ yetarli emas. Yana ${so(n-stat.pul)} kerak`, 5); return false; } stat.pul -= n; return true; };
  function amal(a, q) {
    const id = s.hozir, t = s.tun[id];
    if (a==='yop') return yop();
    if (a==='raqam') { yop(); return raqamSora(); }
    if (a==='ol') {
      if (!s.bor.includes(q)) { if (!tolov(MASHINALAR[q].narx)) return; s.bor.push(q); xabar(`Tabriklaymiz! Siz ${MASHINALAR[q].nom} sotib oldingiz!`, 6); }
      almashtir(q); saqla(); return yop();
    }
    if (a==='rang' && tolov(NARX.rang)) t.rang = q;
    if (a==='disk' && t.disk!==q && tolov(NARX.disk)) t.disk = q;
    if (a==='bz') {
      if (t.bor[q]) t.on[q] = !t.on[q];
      else if (tolov(BEZAK[q][1])) t.bor[q] = t.on[q] = true;
    }
    qolla(id); saqla(); och(tur);
  }
  return {
    faol: () => MASHINALAR[s.hozir], yop,
    // E/F bosilganda: yaqin salon yoki tuning bo‘lsa menyu ochiladi
    kir(p, tezlik) {
      const j = joylar.find(j => j.p.distanceTo(p)<18); if (!j) return false;
      Math.abs(tezlik)>1 ? xabar('Avval to‘xtang') : och(j.tur);
      return true;
    },
    // Telefondagi “Mening mashinalarim”. chaqir: piyoda bo‘lsa mashinani olib kelish
    royxat(ota, chaqir) {
      ota.querySelector('#garaj')?.remove();
      const d = document.createElement('div'); d.id = 'garaj'; d.innerHTML = '<b>Mening mashinalarim</b>';
      for (const k of s.bor.filter(k => MASHINALAR[k])) {
        const b = document.createElement('button'); b.textContent = MASHINALAR[k].nom + (k===s.hozir?' (tanlangan)':'');
        b.onclick = () => chaqir(() => { almashtir(k); saqla(); }); d.append(b);
      }
      ota.append(d);
    },
    yangila(dt, p) {
      for (const e of korgazma) { e.visible = e.parent.position.distanceTo(p)<120; e.rotation.y += dt*.4; }
      if (!pr) return;
      prSahna.forEach(({sc,g},i) => {
        const cam = new THREE.PerspectiveCamera(35, 200/150); cam.position.set(0,2.6,8); cam.lookAt(0,.6,0);
        g.rotation.y += dt*.7; pr.setViewport(i*200,0,200,150); pr.setScissor(i*200,0,200,150); pr.render(sc,cam);
      });
    },
    xarita(c, p, K) {
      c.font = '15px sans-serif';
      for (const j of joylar) {
        const dx = (j.p.x-p.x)/K, dz = (j.p.z-p.z)/K, m = Math.max(1, Math.hypot(dx,dz)/95);
        c.fillText(j.tur==='salon'?'🚗':'🔧', 102+dx/m, 115+dz/m);
      }
    }
  };
}
