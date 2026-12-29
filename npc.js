import * as THREE from 'three';
export function npcYarat({ scene, katak, yol, odam, tovush, yangiMashina }) {
  const tas = (a,b) => a+Math.random()*(b-a);
  const old = h => [Math.cos(h), -Math.sin(h)];
  const kat = (p,h,d,r=0) => katak(p.x+Math.cos(h)*d+Math.sin(h)*r, p.z-Math.sin(h)*d+Math.cos(h)*r);
  const masofa = (p,h) => { let d = 0; while (d<30 && yol(kat(p,h,d+2))) d += 2; return d; };
  const yurakmi = (x,z) => katak(x,z)===0 && [[6,0],[-6,0],[0,6],[0,-6]].some(([a,b]) => yol(katak(x+a,z+b)));
  function joyla(n, c, shart, min, max) {
    for (let i=0; i<400; i++) {
      const a = tas(0,7), r = tas(min,max), x = c.x+Math.cos(a)*r, z = c.z+Math.sin(a)*r;
      if (shart(x,z)) {
        n.g.position.set(x,0,z); n.g.visible = true; n.kut = 0;
        n.h = [0,1,2,3,4,5,6,7].map(k => k*Math.PI/4).sort((a,b) => masofa(n.g.position,b)-masofa(n.g.position,a))[0];
        return;
      }
    }
    n.g.visible = false;
  }
  const piyodalar = [...Array(24)].map((_,i) => ({ g:odam([0x2e7d32,0x6a1b9a,0xef6c00,0x455a64][i%4]), h:0, otish:0, qoch:0 }));
  // Har bir NPC mashina: Cobalt nusxasi
  const mashinalar = [...Array(12)].map(() => {
    const g = new THREE.Group(); g.add(yangiMashina()); g.visible = false; scene.add(g);
    return { g, h:0, v:0, kut:0, signal:0 };
  });
  const kengYol = (x,z) => yol(katak(x,z)) && yol(katak(x+4,z)) && yol(katak(x-4,z));
  const kengYol2 = (x,z) => kengYol(x,z) || (yol(katak(x,z)) && yol(katak(x,z+4)) && yol(katak(x,z-4)));
  let boshlandi = false;
  function ovoz(n, joy) {
    const d = n.g.position.distanceTo(joy);
    if (d<60) { tovush(390,.4,.1*(1-d/60)); tovush(490,.4,.1*(1-d/60)); }
    n.signal = tas(3,6);
  }
  return {
    mashinalar,
    // O‘yinchi signal chalsa piyodalar qochadi
    signal(p) { for (const n of piyodalar) if (n.g.position.distanceTo(p)<18) n.qoch = 2; },
    yangila(dt, joy, oyinchiMashina) {
      const birinchi = !boshlandi; boshlandi = true;
      for (const n of piyodalar) {
        const p = n.g.position;
        if (birinchi || !n.g.visible || p.distanceTo(joy)>120) joyla(n, joy, yurakmi, birinchi?8:50, 90);
        n.qoch -= dt; n.otish -= dt;
        if (Math.random()<dt*.02) n.otish = 7;            // ba’zan yo‘lni kesib o‘tadi
        const k = kat(p,n.h,1);
        if (k===1 || k===3 || (yol(k) && n.otish<=0 && !yol(katak(p.x,p.z)))) n.h += tas(1.5,4.5);
        else {
          const s = (n.qoch>0 ? 4 : 1.3)*dt, [fx,fz] = old(n.h);
          if (p.distanceTo(oyinchiMashina)>3 || n.qoch>0) { p.x += fx*s; p.z += fz*s; }
        }
        n.g.rotation.y = n.h;
      }
      for (const n of mashinalar) {
        const p = n.g.position;
        if (birinchi || !n.g.visible || p.distanceTo(joy)>260 || n.kut>10 || !yol(katak(p.x,p.z)))
          joyla(n, joy, (x,z) => kengYol2(x,z) && Math.hypot(x-oyinchiMashina.x, z-oyinchiMashina.z)>12 && mashinalar.every(o => o===n || !o.g.visible || Math.hypot(x-o.g.position.x, z-o.g.position.z)>9), birinchi?20:120, 220);
        if (masofa(p,n.h)<14) {                            // burilish tanlash
          const eng = [.3,-.3,.7,-.7,1.57,-1.57,3.14].map(a => [a, masofa(p,n.h+a)-Math.abs(a)*3]).sort((a,b) => b[1]-a[1])[0][0];
          n.h += Math.sign(eng)*Math.min(Math.abs(eng), 1.6*dt);
        } else if (!yol(kat(p,n.h,4,3))) n.h += .5*dt;     // o‘ng qatorni ushlash
        else if (yol(kat(p,n.h,4,6))) n.h -= .35*dt;
        const [fx,fz] = old(n.h);
        const tosiq = q => { const dx = q.x-p.x, dz = q.z-p.z, a = dx*fx+dz*fz; return a>0 && a<10 && Math.abs(dx*fz-dz*fx)<2; };
        const men = tosiq(oyinchiMashina) || tosiq(joy);
        const odamBor = piyodalar.some(o => tosiq(o.g.position));
        const stop = men || odamBor || mashinalar.some(o => o!==n && o.g.visible && tosiq(o.g.position));
        n.v += ((stop ? 0 : 9)-n.v)*Math.min(1, (stop?6:1)*dt);
        n.kut = stop ? n.kut+dt : 0; n.signal -= dt;
        if ((men || odamBor) && n.kut>1 && n.signal<=0) ovoz(n, joy);
        p.x += fx*n.v*dt; p.z += fz*n.v*dt; n.g.rotation.y = n.h;
      }
    }
  };
}
