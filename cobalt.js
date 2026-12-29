import * as THREE from 'three';
import { halo } from './chiroq.js';
export function cobaltYarat({ model, eshik, mashina, tovush, xabar }) {
  const c = { motor:false, uzatma:'P', chiroq:0, chap:false, ong:false, avariya:false, kruiz:0, kamar:false, qulf:false, radio:false, kond:false, oyna:false, yoqilgi:+(new URLSearchParams(location.search).get('yoqilgi') ?? 100), masofa:0 };
  const qismlar = [], oynalar = [];
  const ulash = (nom, hx, hy, hz, oq, burchak) => {
    const o = model.getObjectByName(nom); if (!o) return;
    let p = nom==='LTZ_Door_FL' ? eshik : null;
    if (!p) {
      const b = new THREE.Box3().setFromObject(o);
      p = new THREE.Group(); p.position.set(b[hx].x, hy ? b.max.y : 0, hz); model.add(p); p.attach(o);
    }
    qismlar.push({ p, oq, burchak, ochiq:false });
  };
  ulash('LTZ_Door_FL','max',0,-.8,'y',-1.1); ulash('LTZ_Door_FR','max',0,.8,'y',1.1);
  ulash('LTZ_Door_RL','max',0,-.8,'y',-1.1); ulash('LTZ_Door_RR','max',0,.8,'y',1.1);
  ulash('LTZ_Hood','min',1,0,'z',.8); ulash('LTZ_Trunk','max',1,0,'z',-1.1);
  for (const s of ['FL','FR','RL','RR']) model.getObjectByName('LTZ_Door_'+s)?.traverse(o => {
    if (o.isMesh && o.material.name==='LTZ_Glass') oynalar.push({ o, y:o.position.y });
  });
  // Faralar va orqa chiroqlar: material nusxasi yoritiladi
  const chiroqMat = (nom, mat, rang) => {
    const r = [];
    model.getObjectByName(nom)?.traverse(o => {
      if (o.isMesh && o.material.name===mat) { o.material = o.material.clone(); o.material.emissive.set(rang); r.push(o.material); }
    });
    return r;
  };
  const old = chiroqMat('LTZ_Headlights','LTZ_Lamp',0xfff2cc), orqa = chiroqMat('LTZ_Taillights','LTZ_Tail',0xff1500);
  const nur = new THREE.SpotLight(0xfff2cc, 0, 70, .6, .5, 1);
  nur.position.set(2.2,.75,0); nur.target.position.set(14,0,0); mashina.add(nur, nur.target);
  // Burilish chiroqlari: kuzov yuzasini nur bilan topib, lampochkani unga yopishtiramiz
  model.updateMatrixWorld(true);
  const tex = halo();
  const povorot = [-1,1].map(tomon => {
    const mat = new THREE.MeshStandardMaterial({ color:0x6b3500, emissive:0xff8a00, emissiveIntensity:0, roughness:.3 });
    const nurMat = new THREE.SpriteMaterial({ map:tex, color:0xff9a10, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending });
    const lampa = [1,-1].map(() => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(.19,.06,.02), mat), sp = new THREE.Sprite(nurMat);
      sp.scale.set(.6,.45,1); mashina.add(q, sp); return { q, sp };
    });
    const yorug = new THREE.PointLight(0xff8a00, 0, 6); yorug.position.set(0,.9,tomon*1.3); mashina.add(yorug);
    return { mat, nurMat, yorug, lampa, tomon, k:0 };
  });
  // Model yuzasidagi chiroq nuqtalari (model koordinata boshida turganda o‘lchanadi)
  c.joylar = (obj, yOld, yOrqa) => {
    obj.updateMatrixWorld(true);
    const nurcha = new THREE.Raycaster();
    return [-1,1].map(tomon => [[1,yOld],[-1,yOrqa]].map(([old,y]) => {
      nurcha.set(new THREE.Vector3(old*5,y,tomon*.66), new THREE.Vector3(-old,0,0));
      const h = nurcha.intersectObject(obj, true)[0];
      const p = h ? h.point : new THREE.Vector3(old*2.15,y,tomon*.66);
      const n = h ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(old,0,0);
      if (n.x*old<0) n.negate();
      return { p, n };
    }));
  };
  c.qoy = joylar => mashina.updateMatrixWorld() || povorot.forEach((l,i) => l.lampa.forEach(({q,sp},k) => {
    const { p, n } = joylar[i][k];
    q.position.copy(p).addScaledVector(n,-.004); q.lookAt(mashina.localToWorld(p.clone().add(n)));
    sp.position.copy(p).addScaledVector(n,.08);
  }));
  const panel = document.createElement('div');
  panel.className = 'quti'; panel.style.cssText = 'right:12px;bottom:12px;text-align:right;white-space:pre-line';
  document.body.append(panel);
  const shkala = document.createElement('progress'); shkala.max = 100; shkala.style.cssText = 'display:block;width:100%;accent-color:#ffd21f';
  let vaqt = 0, piq = 0, nota = 0, notaVaqt = 0, yordam = false;

  // Uzatma paneli: P R N D
  const stil = document.createElement('style');
  stil.textContent = `#uzatma{position:fixed;left:250px;bottom:12px;padding:8px;border-radius:16px;background:#10182073;backdrop-filter:blur(10px);border:1px solid #fff3;text-align:center}
#uzatma div{display:flex;position:relative}#uzatma i{position:absolute;width:52px;height:52px;border-radius:12px;background:#ffd21f;box-shadow:0 0 18px #ffd21f;transition:transform .25s ease}
#uzatma button{position:relative;width:52px;height:52px;border:0;background:none;color:#aaa;font:700 20px system-ui;cursor:pointer;transition:.25s}
#uzatma button.faol{color:#111;font-size:28px}#uzatma small{display:block;margin-top:4px}
@media(max-width:700px){#uzatma{left:12px;bottom:245px}}`;
  const quti = document.createElement('section'); quti.id = 'uzatma'; quti.hidden = true;
  const qator = document.createElement('div'), belgi = document.createElement('i'), izoh = document.createElement('small');
  const NOM = { P:'To‘xtash (Park)', R:'Orqaga (Reverse)', N:'Neytral', D:'Haydash (Drive)' };
  qator.append(belgi); quti.append(qator, izoh); document.head.append(stil); document.body.append(quti);
  const tugmalar = [...'PRND'].map(g => {
    const b = document.createElement('button'); b.textContent = g; b.title = NOM[g];
    b.onpointerdown = e => { e.preventDefault(); uzatmaOl(g, c.tezlik || 0); };
    qator.append(b); return b;
  });
  // Haqiqiy mashinadagidek: harakatda P/R ga, orqaga ketayotganda D ga o‘tmaydi
  function uzatmaOl(g, v) {
    if (((g==='P' || g==='R') && Math.abs(v)>1) || (g==='D' && v<-1)) return xabar('Avval to‘xtang');
    c.uzatma = g; c.kruiz = 0; tovush(500,.05,.05);
  }

  c.tugma = (kod, ichida, v, yaqin) => {
    if (kod==='KeyU' && (ichida || yaqin)) { c.qulf = !c.qulf; tovush(900,.07); return xabar(c.qulf?'Eshiklar qulflandi':'Qulf ochildi'); }
    const raqam = { Digit7:0, Digit8:1, Digit9:2, Digit0:3, Digit5:4, Digit6:5 }[kod];
    if (qismlar[raqam] && (ichida || (yaqin && !c.qulf))) {
      if (Math.abs(v)>1) return xabar('Avval to‘xtang');
      qismlar[raqam].ochiq = !qismlar[raqam].ochiq; return tovush(130,.08);
    }
    if (!ichida) return;
    if (kod==='KeyI') { if (Math.abs(v)<1) { c.motor = !c.motor; tovush(c.motor?80:60,.5); } }
    else if (kod==='KeyG') uzatmaOl('PRND'[('PRND'.indexOf(c.uzatma)+1)%4], v);
    else if (/^Digit[1-4]$/.test(kod)) uzatmaOl('PRND'[+kod[5]-1], v);
    else if (kod==='KeyL') c.chiroq = (c.chiroq+1)%3;
    else if (kod==='KeyZ') c.chap = !c.chap;
    else if (kod==='KeyX') c.ong = !c.ong;
    else if (kod==='KeyQ') c.avariya = !c.avariya;
    else if (kod==='KeyK') c.kruiz = c.kruiz || c.uzatma!=='D' || v<8 ? 0 : v;
    else if (kod==='KeyB') c.kamar = !c.kamar;
    else if (kod==='KeyR') c.radio = !c.radio;
    else if (kod==='KeyJ') c.kond = !c.kond;
    else if (kod==='KeyO') c.oyna = !c.oyna;
    else if (kod==='KeyM') yordam = !yordam;
  };

  c.yangila = (dt, v, tugma, ichida, tormoz, animatsiya, tun) => {
    vaqt += dt; c.tezlik = v;
    quti.hidden = !ichida;
    const i = 'PRND'.indexOf(c.uzatma);
    belgi.style.transform = `translateX(${i*52}px)`;
    tugmalar.forEach((b,k) => b.classList.toggle('faol', k===i));
    izoh.textContent = NOM[c.uzatma];
    if (tormoz) c.kruiz = 0;
    // Sarf: 100 km ga 8 litr (bak 100 litr)
    if (c.motor) c.yoqilgi = Math.max(0, c.yoqilgi - Math.abs(v)*dt*.00008*(c.sarf||1));
    if (c.yoqilgi<=0) { c.motor = false; c.kruiz = 0; }
    c.masofa += Math.abs(v)*dt/1000;
    qismlar.forEach((q,i) => {
      if (i===0 && animatsiya) return;   // kirish animatsiyasi boshqaradi
      q.p.rotation[q.oq] += ((q.ochiq?q.burchak:0)-q.p.rotation[q.oq])*Math.min(1,6*dt);
    });
    for (const w of oynalar) w.o.position.y += (w.y-(c.oyna?.42:0)-w.o.position.y)*Math.min(1,4*dt);
    for (const m of old) m.emissiveIntensity = c.chiroq;
    for (const m of orqa) m.emissiveIntensity = tormoz ? 2.5 : c.chiroq ? .6 : 0;
    nur.intensity = [0,25,60][c.chiroq]*(c.xenon?1.6:1); nur.color.set(c.xenon?0xcfe4ff:0xfff2cc); nur.distance = c.chiroq===2 ? 110 : 60;
    // Har 0.5 soniyada miltillash, silliq yonish
    const yon = vaqt%1<.5;
    povorot.forEach((l,i) => {
      l.k += ((yon && (c.avariya || (i ? c.ong : c.chap)) ? 1 : 0)-l.k)*Math.min(1,18*dt);
      l.mat.emissiveIntensity = 3*l.k; l.nurMat.opacity = l.k*(.55+.45*tun); l.yorug.intensity = l.k*(1+3*tun);
    });
    if ((c.avariya || c.chap || c.ong) && ichida && (piq -= dt)<=0) { piq = .5; tovush(1300,.02,.04); }
    const ochiq = qismlar.some(q => q.ochiq);
    if (ichida && ((Math.abs(v)>4 && !c.kamar) || (Math.abs(v)>1 && ochiq) || c.uzatma==='R') && vaqt%1<dt) tovush(950,.15,.05);
    if (ichida && c.radio && (notaVaqt -= dt)<=0) { notaVaqt = .3; tovush([294,330,392,440,392,330,294,262][nota++%8], .22, .025); }
    panel.hidden = !ichida;
    if (!ichida) return;
    panel.textContent = `${Math.abs(v*3.6)|0} km/soat | ${c.uzatma} | ${c.motor ? (800+Math.abs(v%9)*450|0)+' ayl/min' : 'Motor o‘chiq (I)'}
Yoqilg‘i ${c.yoqilgi.toFixed(1)} l | ${c.masofa.toFixed(1)} km
${[c.chiroq&&['','Yaqin chiroq','Uzoq chiroq'][c.chiroq], c.kruiz&&'Kruiz', c.kond&&'Konditsioner', c.radio&&'Radio', c.qulf&&'Qulf', ochiq&&'Eshik/kapot ochiq', !c.kamar&&'Kamar taqilmagan (B)'].filter(Boolean).join(' | ')}
${yordam ? 'I motor, G yoki 1-4 uzatma, W gaz, S tormoz\nL chiroq, Z/X burilish, Q avariya, H signal\nK kruiz, B kamar, R radio, J konditsioner\nO oynalar, 7 8 9 0 eshiklar, 5 kapot, 6 yukxona\nU qulf, E stansiyada yoqilg‘i' : 'M — tugmalar'}`;
    shkala.value = c.yoqilgi; panel.append(shkala);
  };
  return c;
}
