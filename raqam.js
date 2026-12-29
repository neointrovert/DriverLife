import * as THREE from 'three';
const VILOYAT = { '01':'Toshkent shahri','10':'Toshkent viloyati','20':'Sirdaryo','25':'Jizzax','30':'Samarqand','40':'Farg‘ona','50':'Namangan','60':'Andijon','70':'Qashqadaryo','75':'Surxondaryo','80':'Buxoro','85':'Navoiy','90':'Xorazm','95':'Qoraqalpog‘iston' };
let tekstura, taxta;
export const raqamMat = () => taxta;
export const raqamOl = () => { try { return localStorage.getItem('tsim_raqam'); } catch { return null; } };

// Davlat raqamini so‘rovchi oyna
export function raqamSora() {
  return new Promise(tayyor => {
    const d = document.createElement('div'); d.id = 'raqam';
    d.style.cssText = 'position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:#06262ce6';
    d.innerHTML = `<div style="display:grid;gap:8px;width:280px;padding:18px;border-radius:14px;border:2px solid #e8b23a;background:#0b4f5c">
<b>Mashinangiz davlat raqamini kiriting</b>
<label>Viloyat <select id="rv">${Object.entries(VILOYAT).map(([k,n]) => `<option value="${k}">${k} — ${n}</option>`).join('')}</select></label>
<label>Format <select id="rf"><option value="A">A 100 OP</option><option value="B">100 AOP</option></select></label>
<input id="r1" maxlength="1" placeholder="Harf (A)"><input id="r2" maxlength="3" inputmode="numeric" placeholder="3 raqam (100)"><input id="r3" maxlength="2" placeholder="2 harf (OP)">
<small id="rx"></small><button id="rs">Saqlash va boshlash</button></div>`;
    document.body.append(d);
    const q = id => d.querySelector('#'+id);
    d.querySelectorAll('input').forEach(i => i.oninput = () => i.value = i.value.toUpperCase().replace(i.id==='r2' ? /[^0-9]/g : /[^A-Z]/g, ''));
    q('rs').onclick = () => {
      const h = q('r1').value, n = q('r2').value, t = q('r3').value;
      if (!h || n.length<3 || t.length<2) return q('rx').textContent = '1 harf, 3 raqam va 2 harf kiriting';
      const r = `${q('rv').value} ` + (q('rf').value==='A' ? `${h} ${n} ${t}` : `${n} ${h}${t}`);
      try { localStorage.setItem('tsim_raqam', r); } catch {}
      d.remove(); chiz(r); tayyor(r);
    };
  });
}
function chiz(matn) {
  if (!tekstura) return;
  const c = tekstura.image.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0,0,512,112);
  c.strokeStyle = '#111'; c.lineWidth = 8; c.strokeRect(4,4,504,104);
  c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = 'bold 66px Arial'; c.fillText(matn||'', 232, 60, 420);
  c.font = 'bold 30px Arial'; c.fillStyle = '#0a6b3c'; c.fillText('UZ', 472, 78);
  tekstura.needsUpdate = true;
}
// Old va orqa raqam taxtachalari (mashina koordinatalarida, +X — old)
export function raqamTaxtasi(mashina, model) {
  const rasm = document.createElement('canvas'); rasm.width = 512; rasm.height = 112;
  tekstura = new THREE.CanvasTexture(rasm); tekstura.colorSpace = THREE.SRGBColorSpace;
  const mat = taxta = new THREE.MeshBasicMaterial({ map:tekstura });
  for (const [nom, old] of [['LTZ_Plate_F',true], ['LTZ_Plate_R',false]]) {
    const o = model.getObjectByName(nom); if (!o) continue;
    const b = new THREE.Box3().setFromObject(o), m = b.getCenter(new THREE.Vector3());
    const q = new THREE.Mesh(new THREE.PlaneGeometry(.52,.115), mat);
    q.position.set(old ? b.max.x+.004 : b.min.x-.004, m.y, m.z); q.rotation.y = old ? Math.PI/2 : -Math.PI/2;
    mashina.add(q);
  }
  chiz(raqamOl());
}
