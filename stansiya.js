import * as THREE from 'three';
// Stansiya koordinatalari (o‘zgartirsa bo‘ladi). O‘yin har birini eng yaqin yo‘l chetiga suradi
const BENZIN_STATIONS = [{x:60,z:60}, {x:1500,z:1300}, {x:-1500,z:-1300}];
const NARX = 12000;   // 1 litr, so‘m

export function stansiyaYarat({ scene, katak, yol, balandlik }) {
  const bosh = (x,z) => [-4,0,4].every(a => [-4,0,4].every(b => katak(x+a,z+b)===0 && balandlik(x+a,z+b)<1));
  const yonida = (x,z) => [[8,0],[-8,0],[0,8],[0,-8]].some(([a,b]) => yol(katak(x+a,z+b)));
  function joy(s) {
    for (let r=0; r<600; r+=3) for (let a=0; a<6.28; a+=3/(r+3)) {
      const x = s.x+r*Math.cos(a), z = s.z+r*Math.sin(a);
      if (bosh(x,z) && yonida(x,z)) return new THREE.Vector3(x,0,z);
    }
    return null;
  }
  const rasm = document.createElement('canvas'); rasm.width = 256; rasm.height = 80;
  const c = rasm.getContext('2d');
  c.fillStyle = '#0a8f3c'; c.fillRect(0,0,256,80); c.fillStyle = '#ffd21f'; c.font = 'bold 52px sans-serif'; c.textAlign = 'center'; c.fillText('BENZIN',128,58);
  const yozuv = new THREE.CanvasTexture(rasm); yozuv.colorSpace = THREE.SRGBColorSpace;
  const mat = color => new THREE.MeshLambertMaterial({ color });
  const royxat = BENZIN_STATIONS.map(joy).filter(Boolean);
  for (const p of royxat) {
    const g = new THREE.Group(); g.position.copy(p); scene.add(g);
    const quti = (w,h,d,m,x,y,z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), m); q.position.set(x,y,z); g.add(q); };
    for (const x of [-3.5,3.5]) for (const z of [-2.5,2.5]) quti(.25,4,.25,mat(0xdddddd),x,2,z);
    quti(8.5,.5,6.5,mat(0x0a8f3c),0,4.2,0); quti(.8,1.5,.5,mat(0xffd21f),0,.75,0);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:yozuv, fog:false })); s.scale.set(8,2.5,1); s.position.y = 6.5; g.add(s);
    const nur = new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,40,8,1,true),
      new THREE.MeshBasicMaterial({ color:0x35e06a, transparent:true, opacity:.3, depthWrite:false, fog:false }));
    nur.position.y = 28; g.add(nur);
  }
  console.log('Benzin stansiyalari:', royxat.map(p => `(${p.x|0}, ${p.z|0})`).join(' '));
  return {
    // E/F: zonada turgan bo‘lsa yoqilg‘i quyadi. true qaytarsa mashinadan tushilmaydi
    quy(mashina, tezlik, cob, stat, xabar) {
      if (!royxat.some(p => p.distanceTo(mashina.position)<14) || cob.yoqilgi>99) return false;
      if (Math.abs(tezlik)>1) { xabar('Avval to‘xtang'); return true; }
      const litr = Math.min(100-cob.yoqilgi, stat.pul/NARX);
      if (litr<.1) { xabar('Mablag‘ yetarli emas'); return false; }
      const haq = Math.round(litr*NARX);
      cob.yoqilgi += litr; stat.pul = Math.max(0, stat.pul-haq);
      xabar(`${litr.toFixed(1)} litr quyildi: −${haq.toLocaleString('ru-RU')} so‘m`, 5);
      return true;
    },
    xarita(ctx, p, K) {
      ctx.fillStyle = '#20e060';
      for (const s of royxat) {
        const dx = (s.x-p.x)/K, dz = (s.z-p.z)/K, m = Math.max(1, Math.hypot(dx,dz)/100);
        ctx.fillRect(105+dx/m, 105+dz/m, 10, 10);
      }
    }
  };
}
