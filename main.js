import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { bolakla, masofaKes, kameraKes } from './optim.js';
import { npcYarat } from './npc.js';
import { cobaltYarat } from './cobalt.js';

import { fizikaYarat } from './collision.js';
import { npcAndoza } from './npcModel.js';

import { stansiyaYarat } from './stansiya.js';

import { kochaChiroqlari } from './chiroq.js';
import { raqamOl, raqamSora, raqamTaxtasi } from './raqam.js';

import { dokonYarat } from './dokon.js';

const $ = id => document.getElementById(id);
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const oldinga = h => V(Math.cos(h), 0, -Math.sin(h));   // mashina modeli +X ga qaragan
const ongga = h => V(Math.sin(h), 0, Math.cos(h));

// ---------- Sahna ----------
const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color();
scene.fog = new THREE.Fog(0, 300, 600);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, 0.5, 700);
const osmon = new THREE.HemisphereLight(0xdfefff, 0x776655, 1.6);
const quyosh = new THREE.DirectionalLight(0xfff1d0, 2);
quyosh.position.set(200, 400, 100);
scene.add(osmon, quyosh);
addEventListener('resize', () => { camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------- Panjara: 1-suv, 2-yo‘l, 3-bino, 4-ko‘prik ----------
const N = 2500, K = 2, YARIM = 2500;
const panjara = new Uint8Array(N*N);
const baland = new Uint8Array(N*N);
const balandlik = (x,z) => baland[Math.floor((z+YARIM)/K)*N+Math.floor((x+YARIM)/K)] || 0;
const katak = (x,z) => {
  const i = Math.floor((x+YARIM)/K), j = Math.floor((z+YARIM)/K);
  return i<0||j<0||i>=N||j>=N ? 3 : panjara[j*N+i];
};
const yol = k => k===2 || k===4;
function chiz(mesh, tur, minY) {
  const p = mesh.geometry.attributes.position, ix = mesh.geometry.index;
  const t = [V(),V(),V()], soni = ix ? ix.count : p.count;
  for (let n=0; n<soni; n+=3) {
    t.forEach((v,k) => {
      v.fromBufferAttribute(p, ix ? ix.getX(n+k) : n+k).applyMatrix4(mesh.matrixWorld);
      v.x = (v.x+YARIM)/K; v.z = (v.z+YARIM)/K;
    });
    const [a,b,c] = t;
    if (Math.max(a.y,b.y,c.y) < minY) continue;
    const d = (b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
    if (Math.abs(d) < 1e-6) continue;
    for (let j=Math.max(0,Math.floor(Math.min(a.z,b.z,c.z))); j<=Math.min(N-1,Math.max(a.z,b.z,c.z)); j++)
      for (let i=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))); i<=Math.min(N-1,Math.max(a.x,b.x,c.x)); i++) {
        const u = ((b.z-c.z)*(i+.5-c.x)+(c.x-b.x)*(j+.5-c.z))/d;
        const w = ((c.z-a.z)*(i+.5-c.x)+(a.x-c.x)*(j+.5-c.z))/d;
        if (u>=0 && w>=0 && u+w<=1) {
          if (tur===3 || tur===0) baland[j*N+i] = Math.max(baland[j*N+i], Math.min(255, Math.max(a.y,b.y,c.y)));
          if (panjara[j*N+i]<tur) panjara[j*N+i] = tur;
        }
      }
  }
}
// Atrofi ham yo‘l bo‘lgan tasodifiy nuqta
const keng = (x,z) => [-4,0,4].every(a => [-4,0,4].every(b => yol(katak(x+a,z+b))));
// Yo‘l cheti (trotuar): o‘zi yo‘lda emas, 4 m nariroqda yo‘l bor
const atrof = [[1,0],[-1,0],[0,1],[0,-1]];
const chetmi = (x,z) => katak(x,z)===0 && balandlik(x,z)<1 && atrof.every(([a,b]) => !yol(katak(x+a*1.5,z+b*1.5))) && atrof.some(([a,b]) => yol(katak(x+a*4,z+b*4)));
function yolNuqta(markaz, min, max) {
  for (let n=0; n<20000; n++) {
    const a = Math.random()*7, r = min+Math.random()*(max-min);
    const x = markaz.x+Math.cos(a)*r, z = markaz.z+Math.sin(a)*r;
    if (chetmi(x,z)) return V(x,0,z);
  }
  return markaz.clone();
}

// ---------- Odam (kapsula) ----------
function odam(rang) {
  const g = new THREE.Group();
  const tana = new THREE.Mesh(new THREE.CapsuleGeometry(.28,.8), new THREE.MeshLambertMaterial({color:rang}));
  const bosh = new THREE.Mesh(new THREE.SphereGeometry(.2), new THREE.MeshLambertMaterial({color:0xd9a37a}));
  tana.position.y = .7; bosh.position.y = 1.6;
  g.add(tana, bosh); scene.add(g);
  return g;
}
const oyinchi = odam(0x1d6fb8), mijoz = odam(0xc0392b);
mijoz.visible = false;
const belgi = new THREE.Mesh(new THREE.CylinderGeometry(4,4,60,20,1,true),
  new THREE.MeshBasicMaterial({color:0xffc830, transparent:true, opacity:.35, side:THREE.DoubleSide, depthWrite:false}));
belgi.visible = false; scene.add(belgi);
const halqa = new THREE.Mesh(new THREE.RingGeometry(1,1.4,32), new THREE.MeshBasicMaterial({color:0xffc830, side:THREE.DoubleSide}));
halqa.rotation.x = -Math.PI/2; halqa.position.y = -29.9; belgi.add(halqa);

// ---------- Mashina ----------
const mashina = new THREE.Group(); scene.add(mashina);
const gildiraklar = []; let eshik;
function pivot(model, obj, nuqta) {
  const p = new THREE.Group(); p.position.copy(nuqta); model.add(p); p.attach(obj); return p;
}
function mashinaTayyorla(model) {
  model.updateMatrixWorld(true);
  for (const s of ['FL','FR','RL','RR']) {
    const shina = model.getObjectByName('LTZ_Tyre_'+s), disk = model.getObjectByName('LTZ_Rim_'+s);
    if (!shina || !disk) continue;
    const p = pivot(model, shina, new THREE.Box3().setFromObject(shina).getCenter(V()));
    p.attach(disk); p.rotation.order = 'YZX';
    gildiraklar.push({p, old: s[0]==='F'});
  }
  const d = model.getObjectByName('LTZ_Door_FL');
  if (d) { const b = new THREE.Box3().setFromObject(d); eshik = pivot(model, d, V(b.max.x, 0, -.8)); }
  mashina.add(model);
}

// ---------- Holat ----------
let holat = 'piyoda', h = 0, tezlik = 0, rul = 0, vy = 0, anim = 0, kirish = true;
let yaw = 0, pitch = .3, kamera = 0, sichqonVaqti = 0, soat = +(new URLSearchParams(location.search).get('vaqt') ?? 9), qadam = 0;
const chiroqlar = kochaChiroqlari(scene);
let dokon, stansiya, cob, npc, fiz, silkinish = 0, fpsVaqt = 0, kadr = 0, fps = 60;
let vazifa = null, xabarVaqti = 0;
let stat = { pul:500000, safar:0, km:0 };
try { stat = { ...stat, ...JSON.parse(localStorage.getItem('tsim')) }; } catch {}
const sinovPul = new URLSearchParams(location.search).get('pul');
if (sinovPul) stat.pul = +sinovPul;
const xabar = (m, s=3) => { $('xabar').textContent = m; xabarVaqti = s; };
const som = n => n.toLocaleString('ru-RU') + ' so‘m';

// ---------- Ovoz (fayl kerak emas) ----------
let audio, motor, motorOvoz, ovozBor = true;
function ovozBoshla() {
  if (audio) return audio.resume();
  audio = new AudioContext();
  motor = audio.createOscillator(); motor.type = 'sawtooth';
  const f = audio.createBiquadFilter(); f.frequency.value = 320;
  motorOvoz = audio.createGain(); motorOvoz.gain.value = 0;
  motor.connect(f).connect(motorOvoz).connect(audio.destination); motor.start();
}
function tovush(chastota, davom, kuch=.1) {
  if (!audio || !ovozBor) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = chastota; o.type = 'square'; g.gain.value = kuch;
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime+davom);
}

// ---------- Boshqaruv ----------
const tugma = {};
function telefon(och = $('telefon').hidden) {
  $('telefon').hidden = !och;
  if (!och) return;
  // Mashinani tanlash; piyoda bo‘lsa 5 soniyada yetib keladi
  dokon.royxat($('telefon'), tanla => {
    telefon(false);
    if (holat==='haydash') return Math.abs(tezlik)<1 ? tanla() : xabar('Avval to‘xtang');
    xabar('Mashina 5 soniyada yetib keladi…', 5);
    setTimeout(() => {
      if (holat!=='piyoda') return;
      tanla(); const p = oyinchi.position;
      for (let r=4; r<300; r+=3) for (let a=0; a<6.28; a+=.3) {
        const x = p.x+Math.cos(a)*r, z = p.z+Math.sin(a)*r;
        if (keng(x,z)) { mashina.position.set(x,0,z); return xabar('Mashinangiz yetib keldi'); }
      }
    }, 5000);
  });
  document.exitPointerLock();
  for (const k in tugma) delete tugma[k];
  $('stat').textContent = `Raqam: ${raqamOl()||'—'} | Balans: ${som(stat.pul)} | Safarlar: ${stat.safar} | Yurilgan: ${stat.km.toFixed(1)} km`;
  const c = $('xarita').getContext('2d'); c.drawImage(xaritaRasm, 0, 0, 300, 300);
  const p = holat==='haydash' ? mashina.position : oyinchi.position;
  c.fillStyle = 'red'; c.fillRect((p.x+YARIM)/5000*300-3, (p.z+YARIM)/5000*300-3, 6, 6);
}
addEventListener('keydown', e => {
  if (!$('yuklash').hidden || $('raqam')) return;
  if ($('dokon')) { if (e.code==='Escape') dokon.yop(); return; }
  if (['Tab','Space','F3','F4'].includes(e.code)) e.preventDefault();
  ovozBoshla();
  if (e.repeat) return;
  if (e.code==='BracketRight') { soat = (soat+1)%24; return xabar(`Vaqt: ${soat|0}:00`); }
  if (e.code==='Tab') return telefon();
  if (e.code==='F3') return fiz.almashtir();
  if (e.code==='F4') {   // Ekran markazidagi obyektni aniqlash
    const nur = new THREE.Raycaster(); nur.setFromCamera(new THREE.Vector2(), camera);
    console.log('Markazda:', nur.intersectObjects(scene.children).slice(0,3).map(h => [h.object.name || h.object.type, h.object.material?.name, h.distance.toFixed(1)]));
    console.log('Sahna:', scene.children.filter(o => o.visible && !/TAS_/.test(o.name)));
    return;
  }
  if (!$('telefon').hidden) return;
  tugma[e.code] = true;
  if (e.code==='KeyC') kamera = (kamera+1)%3;
  if (e.code==='KeyH' && holat==='haydash') { tovush(420,.5); tovush(525,.5); npc.signal(mashina.position); }
  cob.tugma(e.code, holat==='haydash', tezlik, oyinchi.position.distanceTo(mashina.position)<5);
  if (e.code==='KeyE' || e.code==='KeyF') kirChiq();
  if (e.code==='Space' && holat==='piyoda' && oyinchi.position.y===0) vy = 5;
});
addEventListener('keyup', e => tugma[e.code] = false);
addEventListener('blur', () => { for (const k in tugma) delete tugma[k]; });
renderer.domElement.addEventListener('click', () => { ovozBoshla(); renderer.domElement.requestPointerLock(); });
addEventListener('mousemove', e => {
  if (!document.pointerLockElement) return;
  yaw -= e.movementX*.003; sichqonVaqti = 2;
  pitch = THREE.MathUtils.clamp(pitch+e.movementY*.002, -.1, 1.2);
});
$('taksi').onclick = () => {
  const bor = holat==='haydash' ? mashina.position : oyinchi.position;
  const a = yolNuqta(bor, 100, 400), b = yolNuqta(a, 400, 1200);
  const ism = ['Aziz aka','Dilnoza opa','Jasur','Malika'], joy = ['Chilonzor','Yunusobod','Chorsu','Sergeli'];
  const t = x => x[Math.random()*x.length|0];
  vazifa = { a, b, ism:t(ism), joy:t(joy), olindi:false };
  mijoz.position.copy(a); mijoz.visible = true;
  telefon(false); xabar(holat==='haydash' ? 'Mijoz kutmoqda!' : 'Mashinaga o‘tiring');
};
$('erkin').onclick = () => { vazifa = null; mijoz.visible = false; telefon(false); xabar('Erkin rejim'); };
// Sozlama: davlat raqamini o‘zgartirish
const raqamTugma = document.createElement('button'); raqamTugma.textContent = 'Davlat raqamini o‘zgartirish';
$('ovoz').after(raqamTugma);
raqamTugma.onclick = () => { telefon(false); raqamSora(); };
$('ovoz').onclick = () => ovozBor = !ovozBor;

function kirChiq() {
  if (holat==='piyoda') {
    if (oyinchi.position.distanceTo(mashina.position) > 4) return xabar('Mashinaga yaqinroq boring');
    if (cob.qulf) return xabar('Mashina qulflangan (U)');
    kirish = true;
  } else if (holat==='haydash') {
    if (stansiya.quy(mashina, tezlik, cob, stat, xabar)) { try { localStorage.setItem('tsim', JSON.stringify(stat)); } catch {} return; }
    if (dokon.kir(mashina.position, tezlik)) return;
    if (Math.abs(tezlik) > 1) return xabar('Avval to‘xtang');
    const e = eshikJoyi();
    if (katak(e.x,e.z)===3) return xabar('Eshik ochilmaydi, biroz suring');
    kirish = false; oyinchi.visible = true; tezlik = 0;
  } else return;
  holat = 'anim'; anim = 0; tovush(140, .08);
}
const eshikJoyi = () => mashina.position.clone().addScaledVector(ongga(h), -1.7).addScaledVector(oldinga(h), .2);

// ---------- Har kadr ----------
function yangila(dt) {
  const bos = k => tugma[k] ? 1 : 0;
  const gaz = bos('KeyW')-bos('KeyS'), yon = bos('KeyD')-bos('KeyA');
  if (holat==='haydash') {
    const tur = dokon.faol();
    const maxT = tur.tez/3.6 * (tugma.ShiftLeft ? 1 : .6) * (yol(katak(mashina.position.x, mashina.position.z)) ? 1 : .35);
    const tomon = cob.uzatma==='D' ? 1 : cob.uzatma==='R' ? -1 : 0;
    if (cob.motor && cob.yoqilgi>0) tezlik += tomon*bos('KeyW')*(tugma.ShiftLeft ? 9 : 5)*tur.tezl*dt;
    if (tugma.KeyS) tezlik -= Math.sign(tezlik)*Math.min(Math.abs(tezlik), 13*dt);
    tezlik *= Math.exp(-(tugma.Space ? 2.5 : cob.uzatma==='P' ? 8 : .12)*dt);
    if (cob.kruiz && cob.motor) tezlik += (cob.kruiz-tezlik)*Math.min(1,dt);
    if (tezlik > maxT) tezlik += (maxT-tezlik)*Math.min(1,3*dt);
    tezlik = Math.max(tezlik, -8);
    if (cob.uzatma==='P') tezlik = 0;
    rul += (-yon*dokon.faol().rul/(1+Math.abs(tezlik)*.06) - rul)*Math.min(1,8*dt);
    // Kichik qadamlar (sub-step): tez harakatda ham devordan o‘tib ketmaydi
    const qadamlar = Math.max(1, Math.ceil(Math.abs(tezlik)*dt/.2)), d = dt/qadamlar;
    for (let i=0; i<qadamlar; i++) {
      const eskiH = h, eski = mashina.position.clone();
      h += tezlik/2.65*Math.tan(rul)*d*(tugma.Space ? 1.5 : 1);
      mashina.position.addScaledVector(oldinga(h), tezlik*d);
      mashina.rotation.y = h;
      const z = fiz.oyinchi(eski, eskiH);
      h = mashina.rotation.y;
      if (z) {
        const f = oldinga(h), k = Math.abs(f.x*z.x+f.z*z.z), kuch = Math.abs(tezlik)*k;
        if (kuch>2) { tovush(70,.2,Math.min(.25,kuch*.02)); silkinish = Math.min(.5, kuch*.03); }
        tezlik *= 1-Math.min(1.2, k*k*1.2);
      }
    }
    stat.km += Math.abs(tezlik)*dt/1000;
    for (const g of gildiraklar) { g.p.rotation.z -= tezlik*dt/.315; if (g.old) g.p.rotation.y = rul; }
    if (sichqonVaqti<=0 && Math.abs(tezlik)>2)
      yaw += Math.atan2(Math.sin(h-yaw), Math.cos(h-yaw))*Math.min(1,3*dt);
  } else if (holat==='piyoda') {
    const m = oldinga(yaw).multiplyScalar(gaz).addScaledVector(ongga(yaw), yon);
    const p = oyinchi.position;
    if (m.lengthSq()) {
      m.normalize().multiplyScalar((tugma.ShiftLeft ? 6.5 : 2.5)*dt);
      const erkin = (x,z) => katak(x,z)!==3 && katak(x,z)!==1 && mashina.position.distanceTo(V(x,0,z))>1.4;
      if (erkin(p.x+m.x, p.z)) p.x += m.x;
      if (erkin(p.x, p.z+m.z)) p.z += m.z;
      oyinchi.rotation.y = Math.atan2(-m.z, m.x);
      if (p.y===0 && (qadam += m.length()) > 1.1) { qadam = 0; tovush(90, .03, .04); }
    }
    vy -= 14*dt; p.y = Math.max(0, p.y+vy*dt);
    if (p.y===0) vy = 0;
  } else {                                   // kirish / tushish animatsiyasi
    anim = Math.min(1, anim+dt/1.1);
    if (eshik) eshik.rotation.y = -1.1*Math.min(1, Math.sin(Math.PI*anim)*1.6);
    const s = THREE.MathUtils.smoothstep(anim, .2, .8), k = kirish ? s : 1-s;
    oyinchi.position.lerpVectors(eshikJoyi(), mashina.position, k);
    oyinchi.scale.y = 1-.4*k;
    if (anim===1) { holat = kirish ? 'haydash' : 'piyoda'; oyinchi.visible = !kirish; oyinchi.scale.y = 1; yaw = h; if (kirish) xabar('I — motor, 4 — D uzatma, W — gaz, M — barcha tugmalar', 8); }
  }

  // Taksi vazifasi
  const joy = holat==='haydash' ? mashina.position : oyinchi.position;
  belgi.visible = !!vazifa; $('vazifa').hidden = !vazifa;
  if (vazifa) {
    const nishon = vazifa.olindi ? vazifa.b : vazifa.a, d = joy.distanceTo(nishon);
    belgi.position.set(nishon.x, 30, nishon.z);
    $('vazifa').textContent = `${vazifa.olindi ? 'Yetkazing' : 'Mijozni oling'}: ${vazifa.ism} | Manzil: ${vazifa.joy} | Masofa: ${(d/1000).toFixed(2)} km`;
    // Mijoz faqat mashina kelib to‘xtaganda unga qarab yuradi
    const toxtadi = holat==='haydash' && Math.abs(tezlik)<1.5;
    if (!vazifa.olindi && toxtadi && d<12) mijoz.position.addScaledVector(mashina.position.clone().sub(mijoz.position).normalize(), 2*dt);
    if (toxtadi && (vazifa.olindi ? d<10 : mashina.position.distanceTo(mijoz.position)<2.5)) {
      if (!vazifa.olindi) { vazifa.olindi = true; mijoz.visible = false; xabar(`${vazifa.ism} mashinaga o‘tirdi`); tovush(600,.1); }
      else {
        const haq = Math.round((5000+vazifa.a.distanceTo(vazifa.b)*10)/500)*500;
        stat.pul += haq; stat.safar++; vazifa = null;
        xabar(`Manzilga yetib keldingiz. Yaxshi ish! +${som(haq)}`, 5); tovush(880,.25);
        try { localStorage.setItem('tsim', JSON.stringify(stat)); } catch {}
      }
    }
  }

  // Kamera
  const f = oldinga(yaw), nishon = joy.clone().add(V(0,1.3,0));
  if (kamera===2 && holat==='haydash') {
    camera.position.copy(joy).addScaledVector(oldinga(h), .7).add(V(0,1.5,0));
    camera.lookAt(camera.position.clone().add(f).add(V(0,-pitch*.4,0)));
  } else {
    const r = kamera===1 ? 13 : holat==='piyoda' ? 4.5 : 7;
    camera.position.copy(nishon).addScaledVector(f, -r*Math.cos(pitch));
    camera.position.y += r*Math.sin(pitch);
    kameraKes(nishon, camera.position, balandlik);
    camera.lookAt(nishon);
  }

  // Vaqt, kun/tun, HUD, ovoz
  soat = (soat+dt/60)%24; sichqonVaqti -= dt;
  const kun = THREE.MathUtils.clamp(Math.sin((soat-6)/12*Math.PI)*2, .12, 1);
  scene.background.setHex(0x9fd0ee).multiplyScalar(kun); scene.fog.color.copy(scene.background);
  osmon.intensity = .4+1.2*kun; quyosh.intensity = 2*kun;
  $('vaqt').textContent = `Vaqt: ${String(soat|0).padStart(2,'0')}:${String(soat%1*60|0).padStart(2,'0')}` + (holat==='haydash' ? ` | ${Math.abs(tezlik*3.6)|0} km/soat` : '');
  $('pul').textContent = `${som(stat.pul)} | ${fps|0} FPS`;
  if ((xabarVaqti -= dt) <= 0) $('xabar').textContent = '';
  if (motor) {
    motor.frequency.value = 45+Math.abs(tezlik)*5;
    motorOvoz.gain.value = ovozBor && cob.motor ? .08*Math.max(0, 1-joy.distanceTo(mashina.position)/30) : 0;
  }
  cob.yangila(dt, tezlik, tugma, holat==='haydash', holat==='haydash' && !!(tugma.KeyS || tugma.Space), holat==='anim', chiroqlar.yangila(dt, soat, joy));
  npc.yangila(dt, joy, mashina.position);
  fiz.npc(); fiz.oyinchi(mashina.position.clone(), h); fiz.korsat(dt);
  if (silkinish>.01) { camera.position.x += (Math.random()-.5)*silkinish; camera.position.y += (Math.random()-.5)*silkinish; silkinish *= Math.exp(-8*dt); }
  masofaKes(camera.position);
  minimap(joy);
}

// ---------- Xarita ----------
const xaritaRasm = document.createElement('canvas'); xaritaRasm.width = xaritaRasm.height = N;
function xaritaTayyorla() {
  const c = xaritaRasm.getContext('2d'), rasm = c.createImageData(N,N);
  const rang = [[92,128,80],[60,130,190],[235,235,225],[150,120,100],[235,235,225]];
  panjara.forEach((k,i) => rasm.data.set([...rang[k],255], i*4));
  c.putImageData(rasm, 0, 0);
}
function minimap(p) {
  const c = $('minimap').getContext('2d'), x = (p.x+YARIM)/K, y = (p.z+YARIM)/K;
  c.fillStyle = '#345'; c.fillRect(0,0,220,220);
  c.drawImage(xaritaRasm, x-110, y-110, 220, 220, 0, 0, 220, 220);
  if (vazifa) {
    const n = vazifa.olindi ? vazifa.b : vazifa.a;
    let dx = (n.x-p.x)/K, dy = (n.z-p.z)/K; const m = Math.max(1, Math.hypot(dx,dy)/95);
    c.fillStyle = '#ff9d00'; c.beginPath(); c.arc(110+dx/m, 110+dy/m, 7, 0, 7); c.fill();
  }
  stansiya.xarita(c, p, K);
  dokon.xarita(c, p, K);
  c.save(); c.translate(110,110); c.rotate(-(holat==='haydash' ? h : oyinchi.rotation.y));
  c.fillStyle = '#d0021b'; c.beginPath(); c.moveTo(10,0); c.lineTo(-7,6); c.lineTo(-7,-6); c.fill(); c.restore();
}

// ---------- Yuklash ----------
const loader = new GLTFLoader();
const yukla = (url, nom) => loader.loadAsync(url, e => $('yuklash').textContent = `${nom} yuklanmoqda: ${(e.loaded/1e6).toFixed(0)} MB`);
try {
  const shahar = (await yukla('assets/Tashkent-city.glb', 'Shahar')).scene;
  const model = (await yukla('assets/cobalt.glb', 'Cobalt')).scene;
  $('yuklash').textContent = 'Yo‘l xaritasi tayyorlanmoqda…';
  await new Promise(r => setTimeout(r, 50));
  shahar.updateMatrixWorld(true);
  shahar.traverse(o => {
    if (!o.isMesh) return;
    const nom = o.name + o.parent.name, mat = o.material.name;
    if (nom.includes('Bridges')) chiz(o, 4, -1);
    else if (nom.includes('Buildings')) chiz(o, 3, 1.5);
    else if (nom.includes('Ground') && mat==='Asphalt') chiz(o, 2, -1);
    else if (nom.includes('Ground') && mat==='Water') chiz(o, 1, -1);
    else if (nom.includes('Trees')) chiz(o, 0, 1.5);
    // Oq yo‘l chiziqlari asfalt bilan miltillamasligi uchun
    if (nom.includes('RoadPaint')) { o.material = o.material.clone(); Object.assign(o.material, { polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4 }); }
    chiroqlar.qosh(o);
    bolakla(o, scene);
  });
  fiz = fizikaYarat({ scene, mashina, npclar: () => npc.mashinalar });
  fiz.olcha(model);
  const yangiMashina = await npcAndoza(model, renderer);
  shahar.traverse(o => { if (o.isMesh && (o.name+o.parent.name).includes('Buildings')) fiz.devor(o); });
  mashinaTayyorla(model); xaritaTayyorla(); chiroqlar.tayyor();
  raqamTaxtasi(model, model);
  if (!raqamOl()) await raqamSora();
  stansiya = stansiyaYarat({ scene, katak, yol, balandlik });
  cob = cobaltYarat({ model, eshik, mashina, tovush, xabar });
  npc = npcYarat({ scene, katak, yol, odam, tovush, yangiMashina });
  $('yuklash').textContent = 'Mashinalar va salonlar tayyorlanmoqda…';
  dokon = await dokonYarat({ scene, mashina, cobaltModel:model, cobaltG:model, gildiraklar, cob, fiz, stat, xabar, katak, yol, balandlik, renderer });

  // Spawn: markazga eng yaqin keng yo‘l, eng uzun yo‘nalishga qaratib
  let boshi = null;
  for (let r=0; r<2400 && !boshi; r+=4)
    for (let a=0; a<6.28 && !boshi; a+=3/(r+3)) {
      const x = r*Math.cos(a), z = r*Math.sin(a);
      if (keng(x,z)) boshi = V(x,0,z);
    }
  mashina.position.copy(boshi || V());
  let eng = -1;
  for (let i=0; i<16; i++) {
    const a = i*Math.PI/8, f = oldinga(a); let d = 0;
    while (d<200 && yol(katak(mashina.position.x+f.x*d, mashina.position.z+f.z*d))) d += 2;
    if (d>eng) { eng = d; h = a; }
  }
  mashina.rotation.y = h; yaw = h;
  oyinchi.position.copy(eshikJoyi());
  $('yuklash').hidden = true;
  xabar('E — mashinaga o‘tirish, Tab — telefon, ekranni bosing — kamera', 8);
  const soatchi = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(soatchi.getDelta(), .05);
    if ($('telefon').hidden && !$('raqam') && !$('dokon')) yangila(dt);
    dokon.yangila(dt, camera.position);
    renderer.render(scene, camera);
    // FPS past bo‘lsa tasvir aniqligi avtomatik pasayadi
    kadr++; const hozir = performance.now();
    if (hozir-fpsVaqt>1000) {
      fps = kadr*1000/(hozir-fpsVaqt); kadr = 0; fpsVaqt = hozir;
      const pr = renderer.getPixelRatio();
      if (fps<52 && pr>.6) renderer.setPixelRatio(pr-.1);
      else if (fps>58 && pr<Math.min(devicePixelRatio,1.25)) renderer.setPixelRatio(pr+.05);
    }
  });
} catch (e) {
  console.error(e);
  $('yuklash').textContent = 'Xatolik: assets papkasidagi fayllarni tekshiring va lokal server orqali oching. ' + e.message;
}
