window.W3 = (() => {
let P = {};
// charte commune avec le site web (servie par le logiciel : /charte.js)
const CH = window.CHARTE || {}, chT = (k, def) => ((CH[k] || {}).fr) || def;
const SERIF = 'Georgia, "Times New Roman", serif', SANS = '"Segoe UI", Arial, sans-serif';
const prix = v => nb(Math.round(v)) + ' XPF';
const ls = (ctx, p) => ctx.letterSpacing = p + 'px';
function fit(ctx, txt, poids, taille, fam, maxW) { let t = taille; ctx.font = poids + ' ' + t + 'px ' + fam; while (ctx.measureText(txt).width > maxW && t > 12) { t--; ctx.font = poids + ' ' + t + 'px ' + fam; } return t; }
function vague(ctx, W, h) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, h - 46); ctx.bezierCurveTo(W * .78, h + 16, W * .55, h - 64, W * .32, h - 18); ctx.bezierCurveTo(W * .18, h + 8, W * .08, h - 8, 0, h - 30); ctx.closePath(); }
function ligneVague(ctx, W, h, d) { ctx.beginPath(); ctx.moveTo(W, h - 46 + d); ctx.bezierCurveTo(W * .78, h + 16 + d, W * .55, h - 64 + d, W * .32, h - 18 + d); ctx.bezierCurveTo(W * .18, h + 8 + d, W * .08, h - 8 + d, 0, h - 30 + d); }
function pagayeur(ctx, x, y, k, sens) {
  // buste + tête + pagaie double, sens = inclinaison de la pagaie (1 ou -1)
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.arc(0.6, -12, 3.3, 0, 7); ctx.fill();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0.3, -7.2); ctx.lineTo(-1, 2.5); ctx.stroke();
  ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-9 * sens, -11); ctx.lineTo(11 * sens, 8); ctx.stroke();
  const pale = (px, py) => { ctx.save(); ctx.translate(px, py); ctx.rotate(sens * Math.PI / 4); ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 1.8, 0, 0, 7); ctx.fill(); ctx.restore(); };
  pale(-10.3 * sens, -12.3); pale(12.3 * sens, 9.3); ctx.restore();
}
function kayak3q(ctx, places) {
  // kayak vu de 3/4 avant et légèrement de haut : la proue (y > 0) vient vers nous
  const L = 24, W0 = 5.2, hw = y => { const t = Math.abs(y / L); return W0 * Math.pow(Math.max(0, 1 - t * t), .75) * (1 + .22 * y / L); };
  const coque = dy => { ctx.beginPath(); for (let y = -L; y <= L; y += 1) ctx.lineTo(hw(y), y + dy); for (let y = L; y >= -L; y -= 1) ctx.lineTo(-hw(y), y + dy); ctx.closePath(); };
  ctx.globalAlpha = .55; ctx.fillStyle = '#fff'; coque(2.6); ctx.fill();          // flanc (épaisseur)
  ctx.globalAlpha = 1; coque(0); ctx.fill();                                      // pont
  ctx.strokeStyle = 'rgba(25,55,105,.35)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(0, -L + 2); ctx.lineTo(0, L - 2); ctx.stroke();
  const pos = places === 2 ? [-7, 7] : [0];
  pos.forEach((py, i) => {
    ctx.fillStyle = 'rgba(25,55,105,.45)'; ctx.beginPath(); ctx.ellipse(0, py, 3.4, 4.6, 0, 0, 7); ctx.fill();   // hiloire
    ctx.save(); ctx.translate(0, py); ctx.rotate(i % 2 ? .28 : -.22);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();  // manche
    ctx.fillStyle = '#fff'; [-14.5, 14.5].forEach(px => { ctx.beginPath(); ctx.ellipse(px, 0, 3.4, 1.7, 0, 0, 7); ctx.fill(); });
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(25,55,105,.5)'; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.ellipse(0, py + .5, 4.4, 2.6, 0, 0, 7); ctx.fill(); ctx.stroke();                 // épaules
    ctx.beginPath(); ctx.arc(0, py - .8, 2.3, 0, 7); ctx.fill(); ctx.stroke();                               // tête
  });
}
function kayaksDuo(ctx, x, y, k) {
  // pictogramme schématique (style signalétique) : coque en fuseau, personnage = point + trait, pagaie = trait fin
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 4; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
  const th = .5, ca = Math.cos(th), sa = Math.sin(th), SY = .42;
  const P = (cx, cy, u, v) => [cx + u * ca - v * sa, cy + (u * sa + v * ca) * SY];
  const un = (cx, cy, places, sc) => {
    const L = 22 * sc, Wd = 4 * sc; const [ax, ay] = P(cx, cy, 0, L), [bx, by] = P(cx, cy, 0, -L), [lx, ly] = P(0, 0, Wd, 0);
    { const ang = Math.atan2(ay - by, ax - bx), len = Math.hypot(ax - bx, ay - by) / 2; ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2 + 1 * sc); ctx.rotate(ang); ctx.beginPath(); ctx.ellipse(0, 0, len, 2.6 * sc, 0, 0, 7); ctx.fill(); ctx.restore(); }
    (places === 2 ? [-9 * sc, 9 * sc] : [0]).forEach(v => {
      const [px, py] = P(cx, cy, 0, v), h = 7 * sc, [qx, qy] = P(0, 0, 13 * sc, 0);
      ctx.lineWidth = 3.2 * sc; ctx.beginPath(); ctx.moveTo(px, py - 1 * sc); ctx.lineTo(px, py - h); ctx.stroke();       // corps
      ctx.beginPath(); ctx.arc(px, py - h - 3.6 * sc, 2.4 * sc, 0, 7); ctx.fill();                                      // tête
      // bras levés en V (joie)
      ctx.lineWidth = 1.9 * sc; const sy = py - h + 1.6 * sc; [-1, 1].forEach(sg => { ctx.beginPath(); ctx.moveTo(px + sg * .8 * sc, sy); ctx.lineTo(px + sg * 6.8 * sc, sy - 6.6 * sc); ctx.stroke(); });
    });
  };
  un(20, -8, 1, .9); un(-5, 1, 2, 1);
  ctx.restore();
}
function kayaksDuoAncien(ctx, x, y, k) {
  // un kayak simple (derrière, plus petit) et un kayak double place (devant)
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.save(); ctx.globalAlpha = .85; ctx.translate(22, -15); ctx.scale(.6, .6);
  ctx.beginPath(); ctx.moveTo(-18, 5); ctx.quadraticCurveTo(0, 12, 18, 5); ctx.quadraticCurveTo(0, 7.5, -18, 5); ctx.fill(); pagayeur(ctx, 0, 0, 1, -1); ctx.restore();
  ctx.beginPath(); ctx.moveTo(-30, 9); ctx.quadraticCurveTo(-2, 19, 26, 9); ctx.quadraticCurveTo(-2, 12, -30, 9); ctx.fill();
  pagayeur(ctx, -15, 5, .9, 1); pagayeur(ctx, 5, 5, .9, 1);
  ctx.lineWidth = 1.5; ctx.globalAlpha = .8; ctx.beginPath(); ctx.moveTo(-32, 19); ctx.quadraticCurveTo(-26, 16, -20, 19); ctx.quadraticCurveTo(-14, 22, -8, 19); ctx.stroke();
  ctx.restore();
}
function kayakLogo(ctx, x, y, k) {
  // kayakiste de profil : coque effilée, buste, pagaie double inclinée, petite vague
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 5); ctx.quadraticCurveTo(0, 13, 20, 5); ctx.quadraticCurveTo(0, 7.5, -20, 5); ctx.fill();   // coque
  ctx.beginPath(); ctx.arc(1, -12, 3.6, 0, 7); ctx.fill();                                                                  // tête
  ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(0.5, -7); ctx.lineTo(-1.5, 3.5); ctx.stroke();                         // buste
  ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-0.5, -4); ctx.lineTo(6, -1.5); ctx.stroke();                          // bras
  ctx.lineWidth = 1.9; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(13, 10); ctx.stroke();                             // manche
  const pale = (px, py) => { ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 2, 0, 0, 7); ctx.fill(); ctx.restore(); };
  pale(-10.5, -13.5); pale(14.5, 11.5);
  ctx.lineWidth = 1.6; ctx.globalAlpha = .85; ctx.beginPath(); ctx.moveTo(-22, 14); ctx.quadraticCurveTo(-17, 11, -12, 14); ctx.quadraticCurveTo(-7, 17, -2, 14); ctx.stroke();
  ctx.restore();
}
function tiare(ctx, x, y, k, rot) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 6; ctx.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(0, -9, 5.2, 9.5, 0.35, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#f6c544'; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill(); ctx.restore();
}
function tiareGrande(ctx, x, y, k, rot, o) {
  // grande tiaré détourée (contour turquoise foncé) placée derrière le nom
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot);
  const petale = () => { ctx.beginPath(); ctx.ellipse(0, -9, 5.2, 9.5, 0.35, 0, 7); };
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 5; ctx.fillStyle = '#fffaf0';
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / 5); petale(); ctx.fill(); ctx.restore(); }
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = o.accent; ctx.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / 5); petale(); ctx.stroke(); ctx.restore(); }
  // remplissage par-dessus les contours intérieurs pour ne garder que la silhouette
  ctx.fillStyle = '#fffaf0'; for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(0, -9, 4.4, 8.6, 0.35, 0, 7); ctx.fill(); ctx.restore(); }
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 7); g.addColorStop(0, 'rgba(246,197,68,.9)'); g.addColorStop(1, 'rgba(246,197,68,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, 7); ctx.fill(); ctx.restore();
}
function hibiscus(ctx, x, y, k, rot, o) {
  const st = W3.hib || 1, C0 = '#9e1b32', C1 = '#e2344a', C2 = '#ff7a6b', J = '#f6c544';
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const rotN = (n, f) => { for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / n); f(i); ctx.restore(); } };
  const pistil = (L, col) => { ctx.strokeStyle = col || J; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * .35, -L * .45, L * .5, -L); ctx.stroke();
    ctx.fillStyle = col || J; [[0, 0], [1.6, -1.4], [-1.4, -1.2], [1.4, 1.2], [-1.2, 1.4]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(L * .5 + a, -L + b, 1, 0, 7); ctx.fill(); }); };
  if (st === 1) { // vue de profil (style hawaïen) : corolle en trompette, long pistil
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 5;
    const pet = (ang, len, wid, col) => { ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-wid, -len * .35, -wid * 1.1, -len * .9, -wid * .3, -len); ctx.quadraticCurveTo(0, -len * .92, wid * .3, -len * 1.02); ctx.bezierCurveTo(wid * 1.1, -len * .9, wid, -len * .35, 0, 0); ctx.fillStyle = col; ctx.fill(); ctx.restore(); };
    const g = ctx.createLinearGradient(0, 6, 0, -20); g.addColorStop(0, C0); g.addColorStop(.4, C1); g.addColorStop(1, C2);
    pet(-1.15, 19, 9, C0); pet(1.15, 19, 9, C0); pet(-.55, 21, 10, g); pet(.55, 21, 10, g); pet(0, 22, 10.5, g);
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = .6; [-.55, 0, .55].forEach(a => { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -15); ctx.stroke(); ctx.restore(); });
    ctx.fillStyle = '#3f8f4f'; ctx.beginPath(); ctx.moveTo(-4, 1); ctx.quadraticCurveTo(0, 9, 4, 1); ctx.quadraticCurveTo(0, 3.5, -4, 1); ctx.fill();
    ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(-2, 10, -5, 13); ctx.stroke();
    ctx.save(); ctx.rotate(.15); pistil(28); ctx.restore();
  } else if (st === 2) { // papier découpé : aplats superposés, sans contour
    ctx.shadowColor = 'rgba(80,0,10,.35)'; ctx.shadowOffsetX = 1.2; ctx.shadowOffsetY = 1.6;
    const coeur = (R) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-R * .7, -R * .2, -R * .75, -R, -R * .32, -R); ctx.quadraticCurveTo(-R * .08, -R, 0, -R * .82); ctx.quadraticCurveTo(R * .08, -R, R * .32, -R); ctx.bezierCurveTo(R * .75, -R, R * .7, -R * .2, 0, 0); };
    ctx.fillStyle = C2; rotN(5, () => { ctx.rotate(Math.PI / 5); coeur(19); ctx.fill(); });
    ctx.fillStyle = C1; rotN(5, () => { coeur(17); ctx.fill(); });
    ctx.shadowColor = 'transparent'; ctx.fillStyle = C0; rotN(5, () => { ctx.beginPath(); ctx.moveTo(-1.8, 0); ctx.quadraticCurveTo(0, -9, 0, -10); ctx.quadraticCurveTo(0, -9, 1.8, 0); ctx.fill(); });
    ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, 7); ctx.fill(); pistil(13);
  } else if (st === 3) { // aquarelle : couches transparentes et bords flous
    const pe = (R, w) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-w, -R * .3, -w * 1.15, -R * .95, 0, -R); ctx.bezierCurveTo(w * 1.15, -R * .95, w, -R * .3, 0, 0); };
    ctx.filter = 'blur(.6px)';
    [[20, 10, C2, .55, 0], [18.5, 9, C1, .45, .12], [15, 7, C1, .5, -.1], [10, 5, C0, .55, .05]].forEach(([R, w, c, al, dr]) => { ctx.globalAlpha = al; ctx.fillStyle = c; rotN(5, () => { ctx.rotate(dr); pe(R, w); ctx.fill(); }); });
    ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(158,27,50,.5)'; ctx.lineWidth = .5; rotN(5, () => { ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(1.5, -9, 0, -16); ctx.stroke(); });
    pistil(17);
  } else if (st === 4) { // illustration au trait : fond crème, contour pinceau corail
    const pe = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-10, -3, -12, -15, -5, -18); ctx.quadraticCurveTo(-1, -15.5, 1, -18.5); ctx.quadraticCurveTo(4, -15, 6, -17.5); ctx.bezierCurveTo(12, -13, 10, -3, 0, 0); };
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 5; ctx.fillStyle = '#fff4ec'; rotN(5, () => { pe(); ctx.fill(); });
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = C1; ctx.lineWidth = 2.2; rotN(5, () => { pe(); ctx.stroke(); });
    ctx.strokeStyle = C2; ctx.lineWidth = .8; rotN(5, () => { [[-3, -11], [0, -14], [3, -11]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(a * .4, b * .5, a, b); ctx.stroke(); }); });
    ctx.fillStyle = C0; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill(); pistil(15, C0);
  } else { // pictogramme moderne : formes géométriques simples
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 4;
    ctx.fillStyle = C2; rotN(5, () => { ctx.beginPath(); ctx.arc(0, -10, 8.4, 0, 7); ctx.fill(); });
    ctx.shadowColor = 'transparent'; ctx.fillStyle = C1; rotN(5, () => { ctx.beginPath(); ctx.arc(0, -8.5, 5.6, 0, 7); ctx.fill(); });
    ctx.fillStyle = C0; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// pictogramme d'un événement phare d'après son libellé (pas de logo officiel)
// logo importé dans Paramètres (image prête, sinon chargement puis redessin)
const LOGOS_EVT = {};
function logoEvenement(lib) {
  const u = ((S.donnees.parametres || {}).logosEvenements || {})[(lib || '').trim()];
  if (!u) return null;
  let im = LOGOS_EVT[u];
  if (!im) { im = LOGOS_EVT[u] = new Image(); im.onload = () => window._revisuel && window._revisuel(); im.src = u; }
  return im.complete && im.naturalWidth ? im : null;
}
function pictoEvenement(lib) {
  const l = (lib || '').toLowerCase();
  if (/trail|ultra|tmut|rando/.test(l)) return '⛰️';
  if (/marathon|course|run|semi/.test(l)) return '🏃';
  if (/xterra/.test(l) && /trail/.test(l)) return '⛰️';
  if (/xterra|triathlon|vtt|vélo|velo|bike/.test(l)) return '🚴';
  if (/va.?a|pirogue|hawaiki|aito/.test(l)) return '🛶';
  if (/r[ée]gate|voile|sail/.test(l)) return '⛵';
  if (/surf/.test(l)) return '🏄';
  if (/heiva|danse|festival|f[êe]te|concert/.test(l)) return '🌺';
  if (/golf/.test(l)) return '⛳';
  if (/p[êe]che|fishing/.test(l)) return '🎣';
  if (/nage|swim|natation/.test(l)) return '🏊';
  return '🏅';
}
function badge(ctx, k, x, y, r, coul, bord) {
  ctx.save(); ctx.translate(x, y);
  const u = r / 8.5; ctx.strokeStyle = coul; ctx.fillStyle = coul; ctx.lineWidth = 1.7 * u; ctx.lineCap = 'round';
  if (k === 'we') {
    // soleil : rayons triangulaires arrondis, disque dégradé jaune → orangé
    ctx.lineJoin = 'round'; ctx.fillStyle = '#f7b733'; ctx.strokeStyle = '#f7b733'; ctx.lineWidth = 1 * u;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, R = (i % 2 ? 8.2 : 9.4) * u; ctx.beginPath();
      ctx.moveTo(Math.cos(a - .26) * 5.6 * u, Math.sin(a - .26) * 5.6 * u); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a + .26) * 5.6 * u, Math.sin(a + .26) * 5.6 * u); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const g = ctx.createRadialGradient(-1.5 * u, -1.5 * u, .5 * u, 0, 0, 5.4 * u); g.addColorStop(0, '#ffd966'); g.addColorStop(1, '#f39a1e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 5.2 * u, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-1.8 * u, -1.8 * u, 1.3 * u, 0, 7); ctx.fill(); }
  else if (k === 'vac') {
    // parasol de plage : toile plate à rayures, mât droit planté dans le sable
    ctx.save(); ctx.rotate(-0.32); const R = 9 * u, cy = -3.2 * u;
    ctx.save(); ctx.beginPath(); ctx.moveTo(-R, cy); ctx.quadraticCurveTo(0, cy - 8.4 * u, R, cy); ctx.closePath(); ctx.fill(); ctx.clip();
    ctx.globalAlpha = .45; ctx.fillStyle = '#fff'; [-R * .55, R * .15].forEach(x0 => { ctx.beginPath(); ctx.moveTo(0, cy - 4.4 * u); ctx.lineTo(x0, cy + 1); ctx.lineTo(x0 + R * .3, cy + 1); ctx.closePath(); ctx.fill(); }); ctx.restore();
    ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(0, cy - 4.4 * u); ctx.lineTo(0, 7.6 * u); ctx.stroke(); ctx.restore();
    ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.moveTo(-7 * u, 8.4 * u); ctx.quadraticCurveTo(0, 5.6 * u, 7 * u, 8.4 * u); ctx.stroke(); }
  else if (W3.etoile === 'classique') {
    // étoile pleine, pointes nettes et équilibrées
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 3.9 : 9) * u; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + 1 * u); } ctx.closePath(); ctx.fill(); }
  else {
    // étoile de mer : 5 bras effilés et arrondis, petits points de texture
    ctx.rotate(0.15); ctx.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, a1 = a - Math.PI / 5, a2 = a + Math.PI / 5, R = 9.4 * u, r = 4.6 * u;
      if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.quadraticCurveTo(Math.cos(a - .3) * R * .8, Math.sin(a - .3) * R * .8, Math.cos(a - .17) * R, Math.sin(a - .17) * R);
      ctx.quadraticCurveTo(Math.cos(a) * (R + 1.4 * u), Math.sin(a) * (R + 1.4 * u), Math.cos(a + .17) * R, Math.sin(a + .17) * R);
      ctx.quadraticCurveTo(Math.cos(a + .3) * R * .8, Math.sin(a + .3) * R * .8, Math.cos(a2) * r, Math.sin(a2) * r); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; [2.6, 5.2].forEach(d => { ctx.beginPath(); ctx.arc(Math.cos(a) * d * u, Math.sin(a) * d * u, .75 * u, 0, 7); ctx.fill(); }); }
    ctx.beginPath(); ctx.arc(0, 0, .9 * u, 0, 7); ctx.fill(); }
  ctx.restore();
}
function feriesPF(a) {
  const f = Math.floor, b = a % 19, c = f(a / 100), d = a % 100, e = f(c / 4), g = c % 4, h = f((c + 8) / 25), i = f((c - h + 1) / 3), k = (19 * b + c - e - i + 15) % 30, l = f(d / 4), m = d % 4, n = (32 + 2 * g + 2 * l - k - m) % 7, p = f((b + 11 * k + 22 * n) / 451), mo = f((k + n - 7 * p + 114) / 31), jo = ((k + n - 7 * p + 114) % 31) + 1;
  const P = new Date(a, mo - 1, jo), dec = x => { const z = new Date(P); z.setDate(z.getDate() + x); return isoJ(z); }, j = (m2, d2) => a + '-' + String(m2).padStart(2, '0') + '-' + String(d2).padStart(2, '0');
  return [j(1, 1), j(3, 5), dec(-2), dec(1), j(5, 1), j(5, 8), dec(39), dec(50), j(7, 14), j(8, 15), j(11, 1), j(11, 11), j(11, 20), j(12, 25)];
}
// Calendriers des visuels : nuits libres colorées (nuit libre, vacances
// scolaires, week-end vendredi/samedi ou veille de jour férié regroupés), nuits
// prises en gris clair. Visuel Facebook : 3 mois sur une ligne, avec le prix de
// chaque nuit libre (en milliers de XPF). Visuel mailing : 6 mois (3 × 2), sans prix.
const COUL_CAL = { libre: '#0f8b8d', vac: '#2b7bbf', we: '#f28c5b' };
const kXPF = v => (Math.round(v / 100) / 10).toString().replace('.', ',');
function calendriersVisuel(ctx, W, H, yT, yB, o, nbMois, avecPrix) {
  const PX = {}; ((S.res.prix || {}).calendrier || []).forEach(n => PX[n.date] = n);
  const iso = d => isoJ(d), lendemain = s => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + 1); return iso(d); };
  const auj = iso(new Date());
  const libre = s => s >= auj && PX[s] && !PX[s].reservee && !PX[s].bloque && PX[s].direct > 0;
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); d0.setDate(1);
  const fer = new Set(); [d0.getFullYear(), d0.getFullYear() + 1].forEach(a => feriesPF(a).forEach(x => fer.add(x)));
  // week-end / férié prioritaire sur vacances
  const type = s => { const wd = new Date(s + 'T00:00:00').getDay(); if (wd === 5 || wd === 6 || fer.has(lendemain(s))) return 'we'; if ((PX[s] || {}).vacances) return 'vac'; return 'libre'; };
  const cols = 3, lignes = Math.ceil(nbMois / cols), marge = avecPrix ? 28 : 40, gx = avecPrix ? 18 : 26, gy = 12, mw = (W - 2 * marge - (cols - 1) * gx) / cols, cw = mw / 7;
  const mh = (yB - yT - (lignes - 1) * gy) / lignes, hT = avecPrix ? 36 : 30, hJ = avecPrix ? 26 : 22, ch = (mh - hT - hJ) / 6;
  const MOISL = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  for (let k = 0; k < nbMois; k++) {
    const m = new Date(d0); m.setMonth(m.getMonth() + k);
    const x0 = marge + (k % cols) * (mw + gx), y0 = yT + Math.floor(k / cols) * (mh + gy);
    ctx.textAlign = 'center'; ctx.fillStyle = o.texte; ctx.font = '700 ' + (avecPrix ? 26 : 23) + 'px ' + SANS; ls(ctx, 1);
    ctx.fillText(MOISL[m.getMonth()].toUpperCase() + ' ' + m.getFullYear(), x0 + mw / 2, y0 + (avecPrix ? 26 : 22)); ls(ctx, 0);
    ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach((j, i) => { ctx.fillStyle = o.texte2; ctx.font = '600 ' + (avecPrix ? 17 : 15) + 'px ' + SANS; ctx.fillText(j, x0 + i * cw + cw / 2, y0 + hT + (avecPrix ? 18 : 15)); });
    const dec = (m.getDay() + 6) % 7, nj = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    for (let j = 1; j <= nj; j++) {
      const p = dec + j - 1, c = p % 7, l = Math.floor(p / 7);
      const cx = x0 + c * cw, cy = y0 + hT + hJ + l * ch, s = iso(new Date(m.getFullYear(), m.getMonth(), j));
      const L = libre(s), passe = s < auj;
      if (L) { ctx.fillStyle = COUL_CAL[type(s)]; roundRect(ctx, cx + 2, cy + 2, cw - 4, ch - 4, 7); ctx.fill(); }
      ctx.textAlign = 'center';
      if (L && avecPrix) {
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 14px ' + SANS; ctx.fillText(String(j), cx + cw / 2, cy + ch * .40);
        ctx.fillStyle = '#fff'; const tp = kXPF(PX[s].direct); let fz = 19; do { ctx.font = '800 ' + fz + 'px ' + SANS; } while (ctx.measureText(tp).width > cw - 8 && --fz > 11); ctx.fillText(tp, cx + cw / 2, cy + ch * .40 + 21);
      } else {
        ctx.font = (L ? '700 ' : '400 ') + '17px ' + SANS;
        ctx.fillStyle = L ? '#fff' : (passe ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.3)');
        ctx.fillText(String(j), cx + cw / 2, cy + ch / 2 + 6);
      }
      // v3.24 : nuit déjà prise (à venir) : croix au pinceau (v3.25 : sans cercle, estompée)
      if (!L && !passe && PX[s] && (PX[s].reservee || PX[s].bloque)) croixMain(ctx, cx + cw / 2, cy + ch / 2, Math.min(cw, ch) / 2 - 3);
    }
  }
}
// croixMain : la croix au pinceau fournie par le gérant (v3.25), estompée
// (semi-transparente), centrée sur la case. Image chargée une fois au
// démarrage ; tant qu'elle n'est pas prête, deux traits simples la remplacent.
const CROIX_IMG = new Image();
CROIX_IMG.src = 'data:image/png;base64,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';
function croixMain(ctx, x, y, r) {
  ctx.save();
  ctx.globalAlpha = .55;
  const t = r * 1.7;
  if (CROIX_IMG.complete && CROIX_IMG.naturalWidth) {
    const k = t / Math.max(CROIX_IMG.naturalWidth, CROIX_IMG.naturalHeight);
    const w = CROIX_IMG.naturalWidth * k, h = CROIX_IMG.naturalHeight * k;
    ctx.drawImage(CROIX_IMG, x - w / 2, y - h / 2, w, h);
  } else {
    const c = t / 2;
    ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(2, r * .16); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - c, y - c); ctx.lineTo(x + c, y + c); ctx.moveTo(x + c, y - c); ctx.lineTo(x - c, y + c); ctx.stroke();
  }
  ctx.restore();
}
// tache façon graffiti (bombe de peinture) derrière l'encart kayak : contour
// irrégulier et bords adoucis, orange des pastilles en transparence, quelques
// gouttelettes autour. Forme fixe (pas d'aléatoire) : même rendu à chaque dessin.
function tacheGraffiti(ctx, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2 + 10;
  const bord = a => 1 + .07 * Math.sin(3 * a + .6) + .05 * Math.sin(5 * a + 2.1) + .04 * Math.sin(9 * a + .3) + .025 * Math.sin(14 * a + 1.7);
  ctx.save();
  ctx.shadowColor = 'rgba(242,140,91,.3)'; ctx.shadowBlur = 14;
  const g = ctx.createRadialGradient(cx - w * .12, cy - h * .1, 10, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, 'rgba(242,140,91,.36)'); g.addColorStop(.7, 'rgba(242,140,91,.22)'); g.addColorStop(1, 'rgba(242,140,91,.07)');
  ctx.fillStyle = g; ctx.beginPath();
  for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, r = bord(a); const px = cx + Math.cos(a) * rx * r, py = cy + Math.sin(a) * ry * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill();
  // gouttelettes
  ctx.shadowBlur = 4; ctx.fillStyle = 'rgba(242,140,91,.3)';
  [[-.98, -.55, 7], [-1.06, .1, 4], [1.02, .62, 6], [1.09, .2, 3.5], [.62, 1.18, 5], [-.4, -1.2, 4], [.2, -1.17, 3]].forEach(([u, v, r]) => { ctx.beginPath(); ctx.arc(cx + u * rx, cy + v * ry, r, 0, 7); ctx.fill(); });
  ctx.restore();
}
let DESC_PHOTO = 51; // photo descendue : le bord de la piscine touche le bandeau vert
function dessiner(ctx, W, H, img, o) {
  P = S.donnees.parametres || {};
  ctx.clearRect(0, 0, W, H); ls(ctx, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.filter = 'none';
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H);
  const HP = W3.calendrier ? 506 : 604, filtre = img && _comRetouche ? filtreAuto(img) : 'none';
  let ix = 0, iy = 0, iw = W, ih = HP;
  if (img) { const r = Math.max(W / img.naturalWidth, HP / img.naturalHeight); iw = img.naturalWidth * r; ih = img.naturalHeight * r; ix = (W - iw) / 2; iy = W3.calendrier ? Math.min(0, (HP - ih) * .78 + DESC_PHOTO) : (HP - ih) * .5; } // photo remontée : piscine visible
  ctx.save(); vague(ctx, W, HP); ctx.clip();
  if (img) { ctx.filter = filtre; ctx.drawImage(img, ix, iy, iw, ih); ctx.filter = 'none'; } else { ctx.fillStyle = '#5cc2c0'; ctx.fillRect(0, 0, W, HP); }
  let g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, 'rgba(0,0,0,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 200);
  g = ctx.createLinearGradient(0, HP - 260, 0, HP); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); ctx.fillStyle = g; ctx.fillRect(0, HP - 260, W, 260);
  ctx.restore();
  // bandeau des coordonnées qui épouse la vague (séparation photo / infos)
  {
    const h = HP, pts = [];
    const bz = (p0, p1, p2, p3, n) => { for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t; pts.push([m*m*m*p0[0] + 3*m*m*t*p1[0] + 3*m*t*t*p2[0] + t*t*t*p3[0], m*m*m*p0[1] + 3*m*m*t*p1[1] + 3*m*t*t*p2[1] + t*t*t*p3[1]]); } };
    bz([W, h - 46], [W * .78, h + 16], [W * .55, h - 64], [W * .32, h - 18], 80); bz([W * .32, h - 18], [W * .18, h + 8], [W * .08, h - 8], [0, h - 30], 60);
    pts.sort((a, b) => a[0] - b[0]);
    const cy = x => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * ((x - x0) / Math.max(1e-6, x1 - x0)); };
    const EP = 66;
    ctx.beginPath(); pts.forEach(([x, yy], i) => i ? ctx.lineTo(x, yy - 1.5) : ctx.moveTo(x, yy - 1.5)); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + EP); ctx.closePath();
    ctx.fillStyle = o.pied; ctx.fill();
    ctx.strokeStyle = o.accent; ctx.globalAlpha = .55; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, yy], i) => i ? ctx.lineTo(x, yy + EP + 8) : ctx.moveTo(x, yy + EP + 8)); ctx.stroke(); ctx.globalAlpha = 1;
    // texte qui suit la courbe, caractère par caractère
    const cont = [P.telephone, P.email].filter(Boolean).join('      ·      ');
    ctx.font = '600 27px ' + SANS; ls(ctx, 0); const esp = 1.6; let tw = 0; for (const ch of cont) tw += ctx.measureText(ch).width + esp;
    let xx = (W - tw) / 2; ctx.fillStyle = o.piedTexte; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const ch of cont) { const w = ctx.measureText(ch).width, xc = xx + w / 2, a = Math.atan2(cy(xc + 3) - cy(xc - 3), 6);
      ctx.save(); ctx.translate(xc, cy(xc) + EP / 2); ctx.rotate(a); ctx.fillText(ch, 0, 0); ctx.restore(); xx += w + esp; }
    ctx.textBaseline = 'alphabetic';
  }
  // en-tête
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10; ls(ctx, 6); ctx.fillStyle = '#fff'; ctx.font = '600 27px ' + SANS;
  const sk = W3.seam, rr = img ? iw / img.naturalWidth : 1, sx = (img && sk) ? (sk.a * ((58 - 10 - iy) / rr) + sk.b) * rr + ix : W / 2;
  const et = CH.entete || [{ fr: 'MOOREA' }, { fr: 'POLYNÉSIE FRANÇAISE' }];
  ctx.textAlign = 'right'; ctx.fillText(et[0].fr, sx - 38, 58); ctx.textAlign = 'left'; ctx.fillText(et[1].fr, sx + 38 + 6, 58); ctx.restore(); ls(ctx, 0); ctx.textAlign = 'center';
  // petite fleur de tiaré posée sur la ligne de séparation
  tiare(ctx, sx, 48, 1.3, 0.3);
  // médaillon « à partir de » (haut gauche, sur le ciel)
  const R = dispoRanges(90), mini = R.length ? Math.min(...R.map(r => r.min)) : 0;
  if (R.length) {
    ctx.save(); ctx.translate(180, 214); ctx.rotate(-0.05);
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5; ctx.fillStyle = o.med; ctx.beginPath(); ctx.arc(0, 0, 114, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 103, 0, 7); ctx.stroke();
    ctx.fillStyle = o.medTexte; ls(ctx, 0.5); ctx.font = '700 27px ' + SANS; ctx.fillText(chT('aPartir', 'À PARTIR DE'), 0, -44); ls(ctx, 0);
    ctx.font = '800 50px ' + SANS; ctx.fillText(nb(Math.round(mini)), 0, 8); ctx.font = '600 27px ' + SANS; ctx.fillText(chT('parNuit', 'XPF / nuit'), 0, 42); ctx.globalAlpha = .9; ctx.font = 'italic 500 20px ' + SANS; ctx.fillText(chT('horsMenage', 'hors ménage'), 0, 72); ctx.globalAlpha = 1;
    ctx.restore();
  }
  // encart kayak : verre dépoli léger, remonté dans le ciel (horizon libre)
  {
    const K = "'" + o.fk + "'", kp = o.kp || 1;
    const l1 = chT('kayak1', 'À 10 min en kayak'), k2 = (CH.kayak2 || {}).fr || ['des ', 'Tipaniers', ' et du ', 'Coco Beach'], p2 = k2.map((t, i) => [t, i % 2 ? (o.kb || 700) : 400, i % 2 ? 38 : 30]);
    const fnt = (w, t) => w + ' ' + Math.round(t * kp) + 'px ' + K;
    let tot = 0; p2.forEach(([t, w, z]) => { ctx.font = fnt(w, z); tot += ctx.measureText(t).width; });
    ctx.font = fnt(o.kb || 700, 34); const w1 = ctx.measureText(l1).width + 100;
    const bw0 = Math.max(w1, tot) + 60, bh0 = 124, by = 214 - 114;
    // encart centré entre la séparation des deux photos et le bord droit, sans la toucher
    const sxA = yy => (img && sk) ? (sk.a * ((yy - iy) / rr) + sk.b) * rr + ix : W / 2;
    const gauche = Math.max(sxA(by), sxA(by + bh0)) + 22, dispo = W - 22 - gauche;
    const k = Math.min(1, dispo / bw0), bw = bw0 * k, bh = bh0 * k, bx = gauche + (dispo - bw) / 2;
    ctx.save(); ctx.translate(bx, by); ctx.scale(k, k); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 10; ctx.fillStyle = '#fff';
    const xl = (bw0 - w1) / 2; kayaksDuo(ctx, xl + 42, 48, 1.3);
    ctx.textAlign = 'left'; ctx.font = fnt(o.kb || 700, 34); ctx.fillText(l1, xl + 100, 52);
    let x = (bw0 - tot) / 2; p2.forEach(([t, w, z]) => { ctx.font = fnt(w, z); ctx.fillText(t, x, 98); x += ctx.measureText(t).width; });
    ctx.restore(); ctx.textAlign = 'center';
  }
  // nom
  const nom = P.nomCommercial || 'Moorea Pool & Lagoon House';
  fit(ctx, nom, o.tw || '400', o.tz || 84, "'" + o.ft + "'", W - 110); const fNom = ctx.font, nw = ctx.measureText(nom).width, nz = parseFloat(fNom.match(/(\d+(?:\.\d+)?)px/)[1]);
  { const fx = Math.min(W - 70, W / 2 + nw / 2 - 18), fy = HP - 96 - nz * .62;
    if (W3.fleur === 'hibiscus') hibiscus(ctx, fx, fy, 3.0, -0.35, o); else tiareGrande(ctx, fx, fy, 3.1, -0.25, o); }
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16; ctx.fillStyle = '#fff'; ctx.font = fNom; ctx.fillText(nom, W / 2, HP - 96); ctx.restore();
  // accroche
  let y = HP + 102; const acc = chT('accroche', 'Piscine privée  ·  Accès direct au lagon  ·  %n personnes').replace('%n', P.capaciteMax || 10);
  // la capacité est mise en avant dans une pastille pleine (atout de la maison)
  let largAcc = 0; // largeur de la ligne d'accroche : le ruban s'aligne dessus
  { const cap = String(P.capaciteMax || 10), parts = acc.split(/\s*·\s*/), iCap = parts.findIndex(t => t.includes(cap));
    if (iCap < 0) { ctx.fillStyle = o.texte; fit(ctx, acc, '600', 27, SANS, W - 120); ctx.fillText(acc, W / 2, y); largAcc = ctx.measureText(acc).width; }
    else {
      const gauche = parts.filter((_, i) => i !== iCap).join('  ·  '), capTxt = ("Jusqu'à " + parts[iCap].trim()).toUpperCase();
      let fz = 27, fc = 30, wg, wc;
      const mes = () => { ctx.font = '600 ' + fz + 'px ' + SANS; wg = ctx.measureText(gauche).width; ls(ctx, 1); ctx.font = '800 ' + fc + 'px ' + SANS; wc = ctx.measureText(capTxt).width + 40; ls(ctx, 0); };
      for (mes(); wg + 24 + wc > W - 90 && fz > 18; fz--, fc--) mes();
      const x0 = (W - (wg + 24 + wc)) / 2, ph = fc + 22; largAcc = wg + 24 + wc;
      ctx.textAlign = 'left'; ctx.fillStyle = o.texte; ctx.font = '600 ' + fz + 'px ' + SANS; ctx.fillText(gauche, x0, y);
      const px = x0 + wg + 24; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 8; ctx.fillStyle = o.med || o.accent; roundRect(ctx, px, y - fc - 5, wc, ph, ph / 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#fff'; ls(ctx, 1); ctx.font = '800 ' + fc + 'px ' + SANS; ctx.fillText(capTxt, px + 20, y + 1); ls(ctx, 0); ctx.textAlign = 'center';
    } }
  // ruban : période de calendrier couverte
  {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(d0); if (W3.calendrier) { d1.setDate(1); d1.setMonth(d1.getMonth() + (W3.sansPrix ? 6 : 3)); d1.setDate(0); } else d1.setDate(d1.getDate() + 90);
    const fd = (d, an) => d.getDate() + ' ' + MOISAB[d.getMonth()] + (an ? ' ' + d.getFullYear() : '');
    const periode = 'DISPONIBILITÉS DU ' + (fd(d0, d0.getFullYear() !== d1.getFullYear()) + ' AU ' + fd(d1, true)).toUpperCase();
    // ruban : « RÉSERVATIONS : adresse du site » quand le site est publié
    const txt = W3.lien ? 'RÉSERVATIONS : ' + W3.lien : periode;
    // avec le site : « RÉSERVATIONS » discret, adresse web grande, en gras et soulignée
    // avec le site : étiquette orange inclinée « RÉSERVEZ ICI », adresse en grand, curseur qui clique
    const R1 = 'RÉSERVEZ ICI', FR1 = '800 22px ' + SANS, FR2 = '800 32px ' + SANS;
    let tw, tagW = 0, urlW = 0; if (W3.lien) { ctx.font = FR1; ls(ctx, 1.5); tagW = ctx.measureText(R1).width + 34; ctx.font = FR2; ls(ctx, .3); urlW = ctx.measureText(W3.lien).width; tw = tagW + 22 + urlW + 44; }
    y += 64; ctx.font = '700 27px ' + SANS; ls(ctx, 2); if (!W3.lien) tw = ctx.measureText(txt).width; const rw = Math.min(Math.max(tw + 48, largAcc), W - 70), rhh = 50, rx = (W - rw) / 2, ry = y - 34;
    const qd = 34, dec = 9;
    ctx.fillStyle = o.pied; [-1, 1].forEach(sg => { const ex = sg < 0 ? rx - qd + 14 : rx + rw - 14; ctx.beginPath();
      if (sg < 0) { ctx.moveTo(ex + qd, ry + dec); ctx.lineTo(ex, ry + dec); ctx.lineTo(ex + 12, ry + dec + rhh / 2); ctx.lineTo(ex, ry + dec + rhh); ctx.lineTo(ex + qd, ry + dec + rhh); }
      else { ctx.moveTo(ex, ry + dec); ctx.lineTo(ex + qd, ry + dec); ctx.lineTo(ex + qd - 12, ry + dec + rhh / 2); ctx.lineTo(ex + qd, ry + dec + rhh); ctx.lineTo(ex, ry + dec + rhh); }
      ctx.closePath(); ctx.fill(); });
    ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#000'; [[rx, rx + 14], [rx + rw, rx + rw - 14]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a, ry + rhh); ctx.lineTo(b, ry + rhh + dec); ctx.lineTo(b, ry + rhh); ctx.closePath(); ctx.fill(); }); ctx.restore();
    ctx.fillStyle = o.accent; ctx.fillRect(rx, ry, rw, rhh);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    if (W3.lien) { const k = Math.min(1, (rw - 24) / tw); ctx.save(); ctx.translate(W / 2 - tw * k / 2, ry + rhh / 2); ctx.scale(k, k); ctx.textAlign = 'left';
      // étiquette inclinée qui déborde du ruban
      ctx.save(); ctx.translate(tagW / 2, 0); ctx.rotate(-.07); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = o.med === '#fff' || o.med === '#ffffff' ? '#f28c5b' : (o.med || '#f28c5b'); roundRect(ctx, -tagW / 2, -27, tagW, 54, 12); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.font = FR1; ls(ctx, 1.5); ctx.textAlign = 'center'; ctx.fillText(R1, 0, 8); ctx.restore();
      // adresse
      const ux = tagW + 22; ctx.textAlign = 'left'; ctx.font = FR2; ls(ctx, .3); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 4; ctx.fillText(W3.lien, ux, 11);
      ctx.shadowColor = 'transparent';
      // curseur flèche + traits de clic
      const cx0 = ux + urlW + 8, cy0 = -4; ctx.save(); ctx.translate(cx0, cy0); ctx.rotate(-.18);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.lineTo(7.5, 23); ctx.lineTo(13, 35); ctx.lineTo(18, 32.5); ctx.lineTo(12.5, 21); ctx.lineTo(22, 21); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#16353a'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 5; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
      ctx.restore(); ctx.restore(); ctx.font = '700 27px ' + SANS; }
    else ctx.fillText(txt, W / 2, ry + 35, rw - 20);
    ls(ctx, 0);
    if (W3.calendrier && (!W3.sansPrix || W3.lien)) { y += 18; } else { // pas de sous-titre sur les visuels calendrier (période retirée du mailing) // visuel Facebook : l'info tarifs passe dans la ligne du bas
    y += 56; ls(ctx, 2); ctx.font = '600 27px ' + SANS; ctx.fillStyle = o.texte2;
    if (W3.sansPrix && W3.lien) { // mailing : la période passe sous le ruban (le lien est dans le ruban)
      ctx.fillText(periode, W / 2, y, W - 80);
    } else ctx.fillText(W3.sansPrix ? 'RÉSERVEZ EN DIRECT SUR NOTRE SITE' : W3.calendrier ? 'TARIFS EN DIRECT PAR NUIT EN MILLIERS DE XPF, HORS MÉNAGE' : chT('tarifs', 'TARIFS EN DIRECT PAR NUIT, HORS MÉNAGE'), W / 2, y, W - 80); ls(ctx, 0);
    }
  }
  const COLS = { we: '#f5a524', vac: '#2b7bbf', fer: '#ee7a5e' };
  const EMOJI = "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
  // premier événement phare rencontré dans la période (libellé des Paramètres)
  const evenementPeriode = r => { const d = new Date(r.debut + 'T00:00:00'); for (let k = 0; k < r.nuits; k++) { const e = PXC[isoJ(d)]; if (e && e.evenement) return e.evenement; d.setDate(d.getDate() + 1); } return ''; };
  { const items = W3.calendrier ? [['vac', 'Vacances scolaires'], ['we', 'Week-end / férié']] : [['we', 'Week-end'], ['vac', 'Vacances scolaires'], ['fer', 'Jour férié']]; ctx.font = '500 ' + (W3.sansPrix ? 25 : 27) + 'px ' + SANS; ctx.textAlign = 'left';
    const ws = items.map(([, t]) => ctx.measureText(t).width + 38), tot = ws.reduce((a, b) => a + b, 0) + 34 * (items.length - 1); let lx = (W - tot) / 2;
    items.forEach(([k, t], i) => { if (W3.calendrier) { ctx.fillStyle = COUL_CAL[k]; roundRect(ctx, lx + 2, y + 25, 24, 24, 6); ctx.fill(); } else badge(ctx, k, lx + 14, y + 37, 14, COLS[k], o.bg); ctx.fillStyle = o.texte2; ctx.fillText(t, lx + 36, y + 46); lx += ws[i] + 34; }); }
  const PXC = {}; ((S.res.prix || {}).calendrier || []).forEach(nn => PXC[nn.date] = nn);
  if (W3.calendrier) calendriersVisuel(ctx, W, H, y + 74, W3.sansPrix ? H - 34 : H - 124, o, W3.sansPrix ? 6 : 3, !W3.sansPrix); else {
  const RR = R.slice(0, 9), n = Math.max(RR.length, 1), f = 29, zT = y + 98, zB = H - 96, rh = Math.min(46, (zB - zT) / Math.max(n - 1, 1) );
  const x1 = 44, x2 = W - 44, yC = zT + Math.max(0, (zB - zT - (n - 1) * rh) / 2);
  const fer = new Set(); { const yrs = new Set(R.flatMap(r => [+r.debut.slice(0, 4), +r.dep.slice(0, 4)])); yrs.forEach(a => feriesPF(a).forEach(d => fer.add(d))); }
  const drapeaux = r => { const fl = { we: false, vac: false, fer: false }; const d = new Date(r.debut + 'T00:00:00');
    for (let k = 0; k <= r.nuits; k++) { const iso = isoJ(d), wd = d.getDay(); if (k < r.nuits) { if (wd === 5 || wd === 6) fl.we = true; if ((PXC[iso] || {}).vacances) fl.vac = true; } if (fer.has(iso) && wd !== 0 && wd !== 6) fl.fer = true; d.setDate(d.getDate() + 1); }
    return ['we', 'vac', 'fer'].filter(k => fl[k]); };
  // libellé précis en nuits ; police réduite si besoin pour tenir entre les drapeaux et le prix
  // « Nuit du X → Nuit du Y » en colonnes alignées (départ | flèche | fin)
  let fp = f, mw = 0, wl = 0, wa = 0;
  const morceaux = r => periodeNuitsPrecise(r).split(/\s*→\s*/);
  const larg = () => { ctx.font = '500 ' + fp + 'px ' + SANS; wl = 0; let wr = 0; wa = ctx.measureText('→').width;
    RR.forEach(r => { const m = morceaux(r); wl = Math.max(wl, ctx.measureText(m[0]).width); if (m[1]) wr = Math.max(wr, ctx.measureText(m[1]).width); });
    mw = wr ? wl + 16 + wa + 16 + wr : wl; };
  ctx.font = '700 ' + (f + 1) + 'px ' + SANS; const wPx = W3.sansPrix ? 0 : Math.max(...RR.map(r => ctx.measureText(prix(r.min)).width), 0);
  ctx.font = '400 22px ' + SANS; const wN = ctx.measureText('(18 nuits)').width;
  const wEv = RR.some(r => evenementPeriode(r)) ? 136 : 0;
  for (larg(); fp > 20 && x1 + 112 + mw + 22 + wN + wEv + 24 + wPx > x2; fp--) larg();
  RR.forEach((r, l) => {
    const yy = yC + l * rh;
    if (l < RR.length - 1) { ctx.strokeStyle = o.ligne; ctx.lineWidth = 1; ctx.beginPath(); const ys = Math.round(yy - f * .36 + rh / 2) + .5; ctx.moveTo(x1, ys); ctx.lineTo(x2, ys); ctx.stroke(); }
    { const A = drapeaux(r); A.forEach((k, j) => badge(ctx, k, x1 + 16 + (3 - A.length + j) * 32, yy - f * .36, 14, COLS[k], o.bg)); }
    ctx.textAlign = 'left'; ctx.font = '500 ' + fp + 'px ' + SANS; ctx.fillStyle = o.texte;
    { const m = morceaux(r), xa = x1 + 112 + wl + 16; ctx.fillText(m[0], x1 + 112, yy);
      if (m[1]) { ctx.fillStyle = o.accent; ctx.fillText('→', xa, yy); ctx.fillStyle = o.texte; ctx.fillText(m[1], xa + wa + 16, yy); } }
    { const tn = r.nuits + ' nuit' + (r.nuits > 1 ? 's' : ''); // nombre de nuits discret : petit, gris, sans pastille
      ctx.font = '400 22px ' + SANS; ctx.fillStyle = o.texte2; const xn = x1 + 112 + mw + 16; ctx.fillText('(' + tn + ')', xn, yy - 1);
      // événement phare pendant la période : petit pictogramme après le nombre de nuits
      const ev = evenementPeriode(r); if (ev) { const lg = logoEvenement(ev);
        if (lg) { const hL = Math.min(34, rh - 14), wL = Math.min(110, hL * lg.naturalWidth / lg.naturalHeight), hR = wL * lg.naturalHeight / lg.naturalWidth; ctx.drawImage(lg, xn + wN + 10, yy - f * 0.36 - hR / 2, wL, hR); }
        else { ctx.font = '26px ' + EMOJI; ctx.fillText(pictoEvenement(ev), xn + wN + 10, yy); } } }
    if (!W3.sansPrix) { ctx.textAlign = 'right'; ctx.font = '700 ' + (f + 1) + 'px ' + SANS; ctx.fillStyle = r.min === mini ? o.med : o.accent; ctx.fillText(prix(r.min), x2, yy); }
  });
  }
  // ligne ménage / autres dates : pastille bien visible (pas sur le visuel du
  // mailing : l'adresse du site est déjà sous le ruban)
  if (!W3.sansPrix) {
    // visuel du mailing (sans prix) : lien du site de réservation à la place du ménage
    const autres = 'Autres dates sur demande';
    if (W3.calendrier) { // 2 lignes : infos tarifs, puis « Autres dates sur demande » mis en valeur
      const l1 = 'Prix par nuit en milliers de XPF  ·  Ménage : ' + prix(P.fraisMenage || 14500) + ' / séjour';
      ctx.textAlign = 'center'; ctx.fillStyle = o.texte2; ctx.font = '500 25px ' + SANS; ctx.fillText(l1, W / 2, H - 24, W - 40);
      ctx.font = '700 28px ' + SANS; ls(ctx, 1); const aw = ctx.measureText(autres).width + 64, ah = 48, ax = (W - aw) / 2, ay = H - 116;
      ctx.fillStyle = o.med; roundRect(ctx, ax, ay, aw, ah, 24); ctx.fill();
      ctx.fillStyle = o.medTexte || '#fff'; ctx.fillText(autres, W / 2, ay + 34); ls(ctx, 0);
    } else {
    const segs = [['Ménage : ' + prix(P.fraisMenage || 14500) + ' par séjour', '600'], [autres, '400']];
    const sep = '    ·    ', maxW = W - 36;
    let fz = 27, mes = [];
    const mesurer = () => { mes = segs.map(([t, w]) => { ctx.font = w + ' ' + fz + 'px ' + SANS; return ctx.measureText(t).width; }); ctx.font = '400 ' + fz + 'px ' + SANS; return mes.reduce((a, b) => a + b, 0) + ctx.measureText(sep).width * (segs.length - 1) + fz * 2; };
    while (mesurer() > maxW && fz > 18) fz--;
    ctx.textAlign = 'left'; ctx.font = '400 ' + fz + 'px ' + SANS; const aS = ctx.measureText(sep).width;
    const pw = mesurer(), ph = 52, px = (W - pw) / 2, py = H - 22 - ph;
    ctx.save(); ctx.globalAlpha = .08; ctx.fillStyle = o.accent; roundRect(ctx, px, py, pw, ph, 26); ctx.fill(); ctx.restore();
    let x = px + fz; const yb = py + 26 + fz * .33;
    segs.forEach(([t, w], i) => { if (i) { ctx.fillStyle = o.accent; ctx.font = '400 ' + fz + 'px ' + SANS; ctx.fillText(sep, x, yb); x += aS; }
      ctx.fillStyle = o.texte; ctx.font = w + ' ' + fz + 'px ' + SANS; ctx.fillText(t, x, yb); x += mes[i]; });
    }
    ctx.textAlign = 'center';
  }

}
const V = [
 { nom: 'Écume', bg: '#f3faf9', texte: '#16353a', texte2: '#6b8589', accent: '#13a3a8', med: '#13a3a8', medTexte: '#fff', ligne: '#d5ebea', pied: '#16353a', piedTexte: '#fff', ft: 'Pacifico', fk: 'Caveat' },
 { nom: 'Lagon profond', bg: '#0e5a63', texte: '#ffffff', texte2: '#a9d6d6', accent: '#7fe0d8', med: '#ffffff', medTexte: '#0e5a63', ligne: 'rgba(255,255,255,.15)', pied: '#0a454c', piedTexte: '#fff', ft: 'Yellowtail', fk: 'PatrickHand', kb: 400, kp: 1.05 },
 { nom: 'Sable doux', bg: '#faf4ea', texte: '#3a3128', texte2: '#8f8270', accent: '#0f8b8d', med: '#f28c5b', medTexte: '#fff', ligne: '#ece1cf', pied: '#0f8b8d', piedTexte: '#fff', ft: 'KaushanScript', fk: 'Quicksand', kp: 0.9 },
 { nom: 'Corail pastel', bg: '#fff3ee', texte: '#3d2c2a', texte2: '#9a7f78', accent: '#e86f51', med: '#e86f51', medTexte: '#fff', ligne: '#f6ddd4', pied: '#3d2c2a', piedTexte: '#fff', ft: 'Satisfy', fk: 'CaveatBrush', kb: 400 },
 { nom: 'Menthe', bg: '#ecf8f2', texte: '#1f3b33', texte2: '#6f8a81', accent: '#2a9d78', med: '#f4b942', medTexte: '#1f3b33', ligne: '#d3ecdf', pied: '#2a9d78', piedTexte: '#fff', ft: 'Fredoka', fk: 'Fredoka', tw: '600', tz: 78, kp: 0.92 },
 { nom: 'Bleu Moorea', bg: '#edf4fb', texte: '#0f2f4f', texte2: '#6a819a', accent: '#1f77b4', med: '#1f77b4', medTexte: '#fff', ligne: '#d6e4f2', pied: '#0f2f4f', piedTexte: '#fff', ft: 'Sacramento', fk: 'Comfortaa', tz: 96, kp: 0.85 },
 { nom: 'Tiaré', bg: '#fbf8f0', texte: '#2c3a2e', texte2: '#7f8a7f', accent: '#4f8a5b', med: '#e9c46a', medTexte: '#2c3a2e', ligne: '#ebe5d4', pied: '#4f8a5b', piedTexte: '#fff', ft: 'CaveatBrush', fk: 'CaveatBrush', tz: 92, kb: 400 },
 { nom: 'Ardoise & turquoise', bg: '#24323a', texte: '#f1f5f6', texte2: '#9fb0b7', accent: '#3cc3c6', med: '#3cc3c6', medTexte: '#10262b', ligne: 'rgba(255,255,255,.12)', pied: '#1a252b', piedTexte: '#fff', ft: 'Baloo2', fk: 'Baloo2', tw: '700', tz: 78, kp: 0.92 },
 { nom: 'Vanille & lagon', bg: '#fff8e7', texte: '#2d3b45', texte2: '#8a8b80', accent: '#17a2b8', med: '#ff8c61', medTexte: '#fff', ligne: '#f2e7c9', pied: '#17a2b8', piedTexte: '#fff', ft: 'Comfortaa', fk: 'PatrickHand', tw: '700', tz: 70, kb: 400, kp: 1.05 },
 { nom: 'Soir tropical', bg: '#1b3b4b', texte: '#f6f1e7', texte2: '#a7bcc4', accent: '#f6c177', med: '#f6c177', medTexte: '#1b3b4b', ligne: 'rgba(255,255,255,.12)', pied: '#142e3a', piedTexte: '#f6f1e7', ft: 'Pacifico', fk: 'Fredoka', kp: 0.92 },
];
// palette « Sable doux » : valeurs de la charte commune (site web) quand elle est chargée
if (CH.bg) ['bg', 'texte', 'texte2', 'accent', 'med', 'medTexte', 'ligne', 'pied', 'piedTexte', 'ft', 'fk', 'kp'].forEach(k => { if (CH[k] != null) V[2][k] = CH[k]; });
// détecte la ligne de séparation « brume » d'un montage deux photos (bande claire
// quasi verticale dans le ciel) : x = a*y + b en pixels de l'image, sinon null.
function detecterSeparation(img) {
  try {
    const w = 320, s = w / img.naturalWidth, h = Math.round(img.naturalHeight * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, pts = [];
    for (let y = Math.round(h * .02); y < h * .4; y += 2) {
      let best = 1e9, bx = -1;
      for (let xx = Math.round(w * .2); xx < w * .8; xx++) { const i = (y * w + xx) * 4, dd = Math.abs(d[i] - 250) + Math.abs(d[i + 1] - 244) + Math.abs(d[i + 2] - 234); if (dd < best) { best = dd; bx = xx; } }
      if (best < 70) pts.push([y, bx]);
    }
    if (pts.length < 12) return null;
    const n = pts.length, my = pts.reduce((a, p) => a + p[0], 0) / n, mx = pts.reduce((a, p) => a + p[1], 0) / n;
    let num = 0, den = 0; pts.forEach(([y, xx]) => { num += (y - my) * (xx - mx); den += (y - my) ** 2; });
    const a = num / den, b = mx - a * my;
    const res = Math.sqrt(pts.reduce((t, [y, xx]) => t + (xx - (a * y + b)) ** 2, 0) / n);
    if (res > 4 || Math.abs(a) > .6) return null;
    return { a, b: b / s };
  } catch (e) { return null; }
}
return { V, dessiner, pictoEvenement, detecterSeparation, tiare, tiareGrande, hibiscus, kayaksDuo, vague };
})();
