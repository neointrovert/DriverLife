import * as THREE from 'three';
// Yumshoq yorug‘lik halqasi uchun tekstura
export function halo() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fff'); g.addColorStop(.25,'#fff9'); g.addColorStop(1,'#fff0');
  x.fillStyle = g; x.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}
export function kochaChiroqlari(scene) {
  const lampalar = new Map(); let lampaMat, nuqtalar, vaqt = 0;
  const hovuz = [...Array(6)].map(() => { const l = new THREE.PointLight(0xffc46b, 0, 30, 1.2); scene.add(l); return l; });
  return {
    // Shahar modelidagi chiroq meshining lampochka (Gold) qismini topadi
    qosh(o) {
      if (!(o.name+o.parent.name).includes('Lights') || o.material.name!=='Gold') return;
      lampaMat ||= Object.assign(o.material.clone(), { emissive:new THREE.Color(0xffc46b), emissiveIntensity:0 });
      o.material = lampaMat;
      const p = o.geometry.attributes.position, v = new THREE.Vector3();
      for (let i=0; i<p.count; i++) {
        v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
        if (v.y<3) continue;
        const k = Math.round(v.x/4)+','+Math.round(v.z/4);
        if (!lampalar.has(k)) lampalar.set(k, v.clone());
      }
    },
    tayyor() {
      const geo = new THREE.BufferGeometry().setFromPoints([...lampalar.values()]);
      nuqtalar = new THREE.Points(geo, new THREE.PointsMaterial({ map:halo(), color:0xffc46b, size:4, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending }));
      scene.add(nuqtalar);
      console.log('Ko‘cha chiroqlari:', lampalar.size);
    },
    // 19:00 da silliq yonadi, 06:00 da o‘chadi. Qaytadi: 0..1
    yangila(dt, soat, joy) {
      const s = THREE.MathUtils.smoothstep;
      const tun = soat>12 ? s(soat,19,19.3) : 1-s(soat,6,6.3);
      lampaMat && (lampaMat.emissiveIntensity = 3*tun);
      nuqtalar.material.opacity = tun; nuqtalar.visible = tun>0;
      for (const l of hovuz) l.intensity = l.userData.bor ? 25*tun : 0;
      if ((vaqt -= dt)>0) return tun;
      vaqt = .4;
      // Faqat 50 m ichidagi eng yaqin chiroqlar haqiqiy yorug‘lik beradi
      const yaqin = [...lampalar.values()].filter(p => Math.hypot(p.x-joy.x, p.z-joy.z)<50).sort((a,b) => a.distanceToSquared(joy)-b.distanceToSquared(joy));
      hovuz.forEach((l,i) => { l.userData.bor = !!yaqin[i]; if (yaqin[i]) l.position.copy(yaqin[i]).y -= .4; });
      return tun;
    }
  };
}
