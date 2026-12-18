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
function dessiner(ctx, W, H, img, o) {
  P = S.donnees.parametres || {};
  ctx.clearRect(0, 0, W, H); ls(ctx, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.filter = 'none';
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H);
  const HP = 604, filtre = img && _comRetouche ? filtreAuto(img) : 'none';
  let ix = 0, iy = 0, iw = W, ih = HP;
  if (img) { const r = Math.max(W / img.naturalWidth, HP / img.naturalHeight); iw = img.naturalWidth * r; ih = img.naturalHeight * r; ix = (W - iw) / 2; iy = (HP - ih) / 2; }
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
    const bw = Math.max(w1, tot) + 60, bh = 124, bx = W - bw - 40, by = 214 - 114;
    ctx.save(); roundRect(ctx, bx, by, bw, bh, 26); ctx.clip();
    if (img) { ctx.filter = filtre + ' blur(16px) brightness(1.04)'; ctx.drawImage(img, ix, iy, iw, ih); ctx.filter = 'none'; }
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(bx, by, bw, bh);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; roundRect(ctx, bx, by, bw, bh, 26); ctx.stroke();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.40)'; ctx.shadowBlur = 8; ctx.fillStyle = '#fff';
    const xl = bx + (bw - w1) / 2; kayaksDuo(ctx, xl + 42, by + 48, 1.3);
    ctx.textAlign = 'left'; ctx.font = fnt(o.kb || 700, 34); ctx.fillText(l1, xl + 100, by + 52);
    let x = bx + (bw - tot) / 2; p2.forEach(([t, w, z]) => { ctx.font = fnt(w, z); ctx.fillText(t, x, by + 98); x += ctx.measureText(t).width; });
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
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(d0); d1.setDate(d1.getDate() + 90);
    const fd = (d, an) => d.getDate() + ' ' + MOISAB[d.getMonth()] + (an ? ' ' + d.getFullYear() : '');
    const txt = 'DISPONIBILITÉS DU ' + (fd(d0, d0.getFullYear() !== d1.getFullYear()) + ' AU ' + fd(d1, true)).toUpperCase();
    y += 64; ctx.font = '700 27px ' + SANS; ls(ctx, 2); const tw = ctx.measureText(txt).width; const rw = Math.min(Math.max(tw + 48, largAcc), W - 70), rhh = 50, rx = (W - rw) / 2, ry = y - 34;
    const qd = 34, dec = 9;
    ctx.fillStyle = o.pied; [-1, 1].forEach(sg => { const ex = sg < 0 ? rx - qd + 14 : rx + rw - 14; ctx.beginPath();
      if (sg < 0) { ctx.moveTo(ex + qd, ry + dec); ctx.lineTo(ex, ry + dec); ctx.lineTo(ex + 12, ry + dec + rhh / 2); ctx.lineTo(ex, ry + dec + rhh); ctx.lineTo(ex + qd, ry + dec + rhh); }
      else { ctx.moveTo(ex, ry + dec); ctx.lineTo(ex + qd, ry + dec); ctx.lineTo(ex + qd - 12, ry + dec + rhh / 2); ctx.lineTo(ex + qd, ry + dec + rhh); ctx.lineTo(ex, ry + dec + rhh); }
      ctx.closePath(); ctx.fill(); });
    ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#000'; [[rx, rx + 14], [rx + rw, rx + rw - 14]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a, ry + rhh); ctx.lineTo(b, ry + rhh + dec); ctx.lineTo(b, ry + rhh); ctx.closePath(); ctx.fill(); }); ctx.restore();
    ctx.fillStyle = o.accent; ctx.fillRect(rx, ry, rw, rhh);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, ry + 35, rw - 20); ls(ctx, 0);
    y += 56; ls(ctx, 2); ctx.font = '600 27px ' + SANS; ctx.fillStyle = o.texte2; ctx.fillText(W3.sansPrix ? 'RÉSERVEZ EN DIRECT SUR NOTRE SITE' : chT('tarifs', 'TARIFS EN DIRECT PAR NUIT, HORS MÉNAGE'), W / 2, y); ls(ctx, 0);
  }
  const COLS = { we: '#f5a524', vac: '#2b7bbf', fer: '#ee7a5e' };
  const EMOJI = "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
  // premier événement phare rencontré dans la période (libellé des Paramètres)
  const evenementPeriode = r => { const d = new Date(r.debut + 'T00:00:00'); for (let k = 0; k < r.nuits; k++) { const e = PXC[isoJ(d)]; if (e && e.evenement) return e.evenement; d.setDate(d.getDate() + 1); } return ''; };
  { const items = [['we', 'Week-end'], ['vac', 'Vacances scolaires'], ['fer', 'Jour férié']]; ctx.font = '500 27px ' + SANS; ctx.textAlign = 'left';
    const ws = items.map(([, t]) => ctx.measureText(t).width + 38), tot = ws.reduce((a, b) => a + b, 0) + 34 * (items.length - 1); let lx = (W - tot) / 2;
    items.forEach(([k, t], i) => { badge(ctx, k, lx + 14, y + 37, 14, COLS[k], o.bg); ctx.fillStyle = o.texte2; ctx.fillText(t, lx + 36, y + 46); lx += ws[i] + 34; }); }
  const RR = R.slice(0, 9), n = Math.max(RR.length, 1), f = 29, zT = y + 98, zB = H - 96, rh = Math.min(46, (zB - zT) / Math.max(n - 1, 1) );
  const x1 = 44, x2 = W - 44, yC = zT + Math.max(0, (zB - zT - (n - 1) * rh) / 2);
  const PXC = {}; ((S.res.prix || {}).calendrier || []).forEach(nn => PXC[nn.date] = nn);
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
  // ligne ménage / autres dates : pastille bien visible
  {
    // visuel du mailing (sans prix) : lien du site de réservation à la place du ménage
    const sp = !!W3.sansPrix, lien = sp && W3.lien;
    ctx.textAlign = 'left'; const t1 = sp ? 'Réservez en direct' : 'Ménage : ' + prix(P.fraisMenage || 14500) + ' par séjour', t2 = lien ? W3.lien : 'Autres dates sur demande', sep = '    ·    ';
    const F1 = '600 27px ' + SANS, F2 = (lien ? '700' : '400') + ' 27px ' + SANS;
    ctx.font = F1; const a1 = ctx.measureText(t1).width; ctx.font = F2; const a3 = ctx.measureText(t2).width; ctx.font = '400 27px ' + SANS; const a2 = ctx.measureText(sep).width;
    const pw = a1 + a2 + a3 + 56, ph = 52, px = (W - pw) / 2, py = H - 22 - ph;
    ctx.save(); ctx.globalAlpha = .08; ctx.fillStyle = o.accent; roundRect(ctx, px, py, pw, ph, 26); ctx.fill(); ctx.restore();
    let x = px + 28; const yb = py + 35; ctx.fillStyle = o.texte; ctx.font = F1; ctx.fillText(t1, x, yb); x += a1;
    ctx.fillStyle = o.accent; ctx.font = '400 27px ' + SANS; ctx.fillText(sep, x, yb); x += a2; ctx.fillStyle = lien ? o.accent : o.texte; ctx.font = F2; ctx.fillText(t2, x, yb);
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
