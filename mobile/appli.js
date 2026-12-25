// GestionMPLH mobile : consultation seule des réservations.
// Les données arrivent chiffrées (donnees.json, AES-256-GCM) et sont
// déchiffrées ici, dans le téléphone, avec le mot de passe choisi dans le
// logiciel (Paramètres › Appli mobile). Les réservations ne sont pas modifiables
// depuis l'appli ; seuls un « projet de réservation » et l'inventaire des stocks
// peuvent être envoyés (par e-mail, relevé ensuite par le logiciel).
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { D: null, cle: null, paquet: null, vue: 'accueil', filtre: 'avenir', q: '', mois: null, jourSel: null };

// ---------- formats ----------
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function nb(x) { return x == null || x === '' || isNaN(x) ? '' : Math.round(Number(x)).toLocaleString('fr-FR').replace(/ | /g, ' '); }
const xpf = x => x == null || x === '' ? '' : nb(x) + ' F';
function dfr(s) { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; }
function dcourt(s) { if (!s) return ''; const [, m, d] = s.split('-'); return `${d}/${m}`; }
function djour(s) { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return JOURS[d.getDay()] + ' ' + dcourt(s); }
function isoJ(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ajJours(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoJ(d); }
function ajMois(iso, n) { const d = new Date(iso.slice(0, 7) + '-01T12:00:00'); d.setMonth(d.getMonth() + n); return isoJ(d); }
const auj = () => isoJ(new Date());
function nuits(r) { return r.nuits ?? Math.round((new Date(r.depart + 'T00:00:00') - new Date(r.arrivee + 'T00:00:00')) / 864e5); }
const client = r => esc(((r.prenom || '') + ' ' + (r.nom || '')).trim());
function canal(nom) { return (S.D.canaux || []).find(c => c.nom === nom) || { nom, couleur: '#888', lettre: '?' }; }
function pill(r) {
  if (r.aConfirmer) return '<span class="pill aconfirmer">A confirmer</span>';
  const c = canal(r.canal); return r.canal ? `<span class="pill" style="background:${esc(c.couleur)}">${esc(r.canal)}</span>` : '';
}
// statut de règlement affiché (même règle que le logiciel)
function reg(r) {
  const s = r.statutReg; if (!s || r.aConfirmer) return '';
  let t = s, cl = s.split(/[ ']/)[0];
  if (s === "Pas d'acompte dû" && /airbnb/i.test(r.canal || '')) { t = 'Payé ABnB'; cl = 'Soldé'; }
  else if ((s === 'Partiel' || s === 'Acompte OK') && r.arrivee) {
    const ech = ajJours(r.arrivee, -29), rouge = ajJours(r.arrivee, -15), a = auj();
    t = 'Solde au ' + dcourt(ech); cl = a >= rouge ? 'En' : a >= ech ? 'Partiel' : 'Soldé';
  }
  return `<span class="st st-${esc(cl)}">${esc(t)}</span>`;
}
function toast(msg, err) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = 'toast cache', 4000);
}

// ---------- clé et chiffrement ----------
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function base() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('gmplh-mobile', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cle');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
async function lireCle() {
  try {
    const db = await base();
    return await new Promise(ok => { const q = db.transaction('cle').objectStore('cle').get('k'); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); });
  } catch (e) { return null; }
}
async function ecrireCle(v) {
  try {
    const db = await base();
    await new Promise(ok => { const t = db.transaction('cle', 'readwrite'); v ? t.objectStore('cle').put(v, 'k') : t.objectStore('cle').delete('k'); t.oncomplete = ok; t.onerror = ok; });
  } catch (e) { }
}
async function deriver(mdp, p) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(p.sel), iterations: p.iter }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
async function dechiffrer(cle, p) {
  const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(p.iv) }, cle, b64(p.donnees));
  return JSON.parse(new TextDecoder().decode(clair));
}

// ---------- chargement ----------
async function telecharger() {
  try {
    const r = await fetch('donnees.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const p = await r.json();
    try { localStorage.setItem('gmplh.paquet', JSON.stringify(p)); } catch (e) { }
    return { p, horsLigne: false };
  } catch (e) {
    const l = localStorage.getItem('gmplh.paquet');
    if (l) return { p: JSON.parse(l), horsLigne: true };
    throw new Error('Données introuvables : vérifiez la connexion internet.');
  }
}
async function charger(manuel) {
  const b = $('#btnRafr'); b.classList.add('tourne');
  try {
    const { p, horsLigne } = await telecharger();
    S.paquet = p; S.horsLigne = horsLigne;
    if (!S.cle) { const m = await lireCle(); if (m && m.sel === p.sel) S.cle = m.cle; }
    if (S.cle) {
      try { S.D = await dechiffrer(S.cle, p); }
      catch (e) { S.cle = null; S.D = null; await ecrireCle(null); }
    }
    if (!S.D) return verrouiller('');
    $('#verrou').classList.add('cache');
    ['#haut', '#onglets'].forEach(s => $(s).classList.remove('cache'));
    rendre();
    if (manuel) toast(horsLigne ? 'Pas de connexion : dernière copie affichée.' : 'Données à jour.');
  } catch (e) {
    if (S.D) toast(e.message, true); else { $('#vue').innerHTML = `<div class="chargement">${esc(e.message)}<br><br><button class="btn" onclick="charger(true)">Réessayer</button></div>`; }
  } finally { b.classList.remove('tourne'); }
}
function verrouiller(msg) {
  S.D = null; S.cle = null;
  $('#verrou').classList.remove('cache'); $('#vMsg').textContent = msg || '';
  ['#haut', '#onglets'].forEach(s => $(s).classList.add('cache'));
  $('#vue').innerHTML = '';
  $('#mdp').value = '';
}
$('#fVerrou').onsubmit = async e => {
  e.preventDefault();
  const mdp = $('#mdp').value; if (!mdp || !S.paquet) return;
  $('#btnOuvrir').disabled = true; $('#vMsg').textContent = 'Déchiffrement…';
  try {
    const cle = await deriver(mdp, S.paquet);
    S.D = await dechiffrer(cle, S.paquet); S.cle = cle;
    if ($('#souvenir').checked) await ecrireCle({ sel: S.paquet.sel, cle });
    $('#vMsg').textContent = '';
    charger(false);
  } catch (x) { $('#vMsg').textContent = 'Mot de passe incorrect.'; }
  finally { $('#btnOuvrir').disabled = false; }
};
$('#btnRafr').onclick = () => charger(true);
$('#btnVerr').onclick = async () => { await ecrireCle(null); verrouiller('Appli verrouillée.'); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.D) charger(false); });
window.addEventListener('hashchange', () => S.D && rendre());

// ---------- rendu ----------
function entete() {
  const g = new Date(S.D.genere), age = (Date.now() - g) / 36e5;
  $('#hNom').textContent = S.D.nom || 'GestionMPLH';
  $('#hMaj').textContent = 'Données du ' + g.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' à ' + g.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + (S.horsLigne ? ' · hors ligne' : '');
  const v = $('#vieux');
  if (age > 8) { v.textContent = `Copie vieille de ${age < 48 ? Math.round(age) + ' h' : Math.round(age / 24) + ' jours'} : le logiciel n'a pas tourné depuis. Les tâches peuvent ne plus être à jour.`; v.classList.remove('cache'); }
  else v.classList.add('cache');
}
function rendre() {
  const h = (location.hash.slice(1) || 'accueil').split('/');
  S.vue = h[0];
  entete();
  $$('#onglets a').forEach(a => a.classList.toggle('actif', a.dataset.v === S.vue || (S.vue === 'resa' && a.dataset.v === (S.depuis || 'resas'))));
  const f = { accueil: vAccueil, resas: vResas, cal: vCal, resa: () => vResa(decodeURIComponent(h[1] || '')), projet: vProjet, repondre: vRepondre, stocks: vStocks }[S.vue] || vAccueil;
  $('#vue').innerHTML = f();
  (APRES[S.vue] || (() => { }))();
  if (S.vue !== S.vuePrec) scrollTo(0, 0);
  S.vuePrec = S.vue;
}
const APRES = {};
const resas = () => S.D.resas || [];
const confirmees = () => resas().filter(r => !r.aConfirmer && r.arrivee && r.depart);
const parId = id => resas().find(r => r.id === id);
function lier() { $$('[data-id]').forEach(el => el.onclick = () => { S.depuis = S.vue; location.hash = 'resa/' + encodeURIComponent(el.dataset.id); }); }

const TYPE_TACHE = { ficheCorr: '🧹', fiche: '🧹', ficheAnnulee: '🚫', confirmation: '📝', relance: '🔔', derniere: '⛔', acompte: '⏳', acrecu: '🙏', solde: '💶', livret: '📖', arrivee: '🌺', encours: '🏝️', veille: '🧳', avis: '⭐', fiches: '🧹', demande: '📨', projet: '📨', demandeSite: '📨' };
function ligneResa(r, droite) {
  return `<div class="ligne clic" data-id="${esc(r.id)}"><div class="corps"><b>${client(r)}</b> ${pill(r)}${r.off ? ' <span class="off">OFF</span>' : ''}
    <div class="sej">${djour(r.arrivee)} → ${djour(r.depart)} · ${nuits(r)} nuit${nuits(r) > 1 ? 's' : ''} · ${r.occupants} pers.${r.litBebe === 'Oui' ? ' 👶' : ''}</div></div>
    <div class="droite">${droite ?? (reg(r) + (r.solde > 0 ? `<div class="sej">${xpf(r.solde)}</div>` : ''))}</div></div>`;
}
function vAccueil() {
  const a = auj(), R = confirmees();
  const enSejour = R.filter(r => r.arrivee <= a && r.depart > a);
  const arr = R.filter(r => r.arrivee === a), dep = R.filter(r => r.depart === a);
  const noms = l => l.map(client).join(', ');
  const T = S.D.taches || [], V = S.D.verifs || [];
  const tuile = (lib, val, note = '', cls = '') => `<div class="tuile ${cls}"><div class="lib">${lib}</div><div class="val">${val}</div>${note ? `<div class="note">${note}</div>` : ''}</div>`;
  const proch = (S.D.arrivees || []).map(parId).filter(r => r && r.arrivee >= a).slice(0, 5);
  const aconf = resas().filter(r => r.aConfirmer && r.depart >= a);
  const PR = S.D.prospects || [];
  return `${PR.length ? `<h2>📇 Nouvelles demandes de prospects (${PR.length})</h2>
  <div class="carte">${PR.map((p, i) => `<div class="ligne"><div class="ic">📇</div><div class="corps"><b>${esc(p.nom || p.email)}</b>${p.date ? ` <span class="sej">${esc(dcourt(p.date))}</span>` : ''}
    <div class="sej">${esc(p.sujet || '')}</div>
    <details><summary class="sej" style="color:var(--bleu)">Voir la demande et la réponse préparée</summary><div class="sej" style="white-space:pre-wrap;margin:6px 0">${esc(p.message || '')}</div><div style="white-space:pre-wrap;border-left:3px solid var(--bleu);padding-left:8px;margin:6px 0">${esc(p.repTexte || '')}</div></details>
    <div class="actions">${p.brouillon ? `<a href="#" data-gm="1">📝 Brouillon prêt dans Gmail</a>` : ''}<a href="#" data-prep="${i}">✉️ ${p.brouillon ? 'Nouveau message' : 'Répondre dans Gmail'}</a><a href="#" data-cop="${i}">📋 Copier</a></div></div></div>`).join('')}
    <div class="ligne"><div class="corps sej">« 📝 Brouillon prêt » ouvre l'appli Gmail : la réponse (dates, prix du site, questions) t'attend dans les Brouillons, dans le fil de sa demande. Sinon « Répondre dans Gmail » ouvre un message prérempli. Une fois envoyée depuis la boîte de la maison, le logiciel ajoute le prospect à la base tout seul. Pour un e-mail que le PC n'a pas encore vu : onglet ✉️ Répondre.</div></div></div>` : ''}
  <div class="tuiles">
    ${tuile('Arrivées aujourd’hui', arr.length, noms(arr))}${tuile('Départs aujourd’hui', dep.length, noms(dep))}
    ${tuile('En séjour', enSejour.length ? enSejour.length : '—', enSejour.map(r => client(r) + ' (départ ' + dcourt(r.depart) + ')').join(', '), 'large')}
    ${tuile('Tâches à faire', T.length)}${tuile('Alertes', V.filter(v => v.niveau === 'alerte').length, V.filter(v => v.niveau !== 'alerte').length + ' point(s) d’attention')}
  </div>
  <h2>Tâches à faire</h2>
  <div class="carte">${T.length ? (S.toutes ? T : T.slice(0, 6)).map(t => `<div class="ligne ${t.resaId ? 'clic' : ''}" ${t.resaId ? `data-id="${esc(t.resaId)}"` : ''}><div class="ic">${TYPE_TACHE[t.type] || '•'}</div><div class="corps"><div class="${t.urgent ? 'urgent' : ''}">${esc(t.titre)}</div>${t.detail ? `<div class="sej">${esc(t.detail)}</div>` : ''}</div>${t.echeance ? `<div class="droite sej">${esc(dcourt(t.echeance.slice(0, 10)))}</div>` : ''}</div>`).join('') + (T.length > 6 && !S.toutes ? `<div class="ligne clic" id="tToutes"><div class="corps" style="text-align:center;color:var(--bleu);font-weight:600">Voir les ${T.length - 6} autres tâches</div></div>` : '') : '<div class="vide">Rien à faire pour le moment. 🎉</div>'}</div>
  <h2>Prochaines arrivées</h2>
  <div class="carte">${proch.length ? proch.map(r => ligneResa(r)).join('') : '<div class="vide">Aucune arrivée à venir.</div>'}</div>
  ${aconf.length ? `<h2>A confirmer (${aconf.length})</h2><div class="carte">${aconf.map(r => ligneResa(r, '')).join('')}</div>` : ''}
  <h2>Vérifications et alertes (${V.length})</h2>
  <div class="carte">${V.length ? V.map(v => `<div class="ligne verif ${esc(v.niveau)} ${v.resaId ? 'clic' : ''}" ${v.resaId ? `data-id="${esc(v.resaId)}"` : ''}><div class="ic">${v.niveau === 'alerte' ? '⛔' : '⚠️'}</div><div class="corps"><b>${esc(v.titre)}</b><div class="sej">${esc(v.detail)}</div></div></div>`).join('') : '<div class="vide">Aucune anomalie détectée. ✅</div>'}</div>`;
}
APRES.accueil = () => {
  lier(); const t = $('#tToutes'); if (t) t.onclick = () => { S.toutes = true; rendre(); };
  $$('[data-prep]').forEach(a => a.onclick = e => {
    e.preventDefault();
    const p = (S.D.prospects || [])[+a.dataset.prep]; if (!p) return;
    location.href = lienGmailNouveau(p.email, p.repSujet || '', p.repTexte || '');
  });
  $$('[data-cop]').forEach(a => a.onclick = e => { e.preventDefault(); const p = (S.D.prospects || [])[+a.dataset.cop]; if (p) copier(p.repTexte || ''); });
  $$('[data-gm]').forEach(a => a.onclick = e => { e.preventDefault(); location.href = lienGmailAppli(); });
};

function vResas() {
  const f = (k, l) => `<button data-f="${k}" class="${S.filtre === k ? 'actif' : ''}">${l}</button>`;
  return `<div class="barre"><input id="q" type="search" placeholder="Rechercher (nom, n°, téléphone…)" value="${esc(S.q)}"></div>
  <div class="filtres">${f('avenir', 'À venir')}${f('encours', 'En cours')}${f('aconf', 'A confirmer')}${f('nonsolde', 'Non soldées')}${f('passe', 'Passées')}${f('tout', 'Toutes')}</div>
  <div id="liste"></div>`;
}
function dessinerListe() {
  const a = auj(), q = S.q.trim().toLowerCase();
  let L = resas().filter(r => {
    if (q && ![r.nom, r.prenom, r.reference, r.numero, r.telephone, r.email, r.commentaires].join(' ').toLowerCase().includes(q)) return false;
    switch (S.filtre) {
      case 'avenir': return !r.aConfirmer && r.arrivee > a;
      case 'encours': return !r.aConfirmer && r.arrivee <= a && r.depart > a;
      case 'aconf': return r.aConfirmer;
      case 'nonsolde': return !r.aConfirmer && r.solde > 0;
      case 'passe': return !r.aConfirmer && r.depart <= a;
    }
    return true;
  });
  const desc = S.filtre === 'passe';
  L.sort((x, y) => (x.arrivee < y.arrivee ? -1 : x.arrivee > y.arrivee ? 1 : 0) * (desc ? -1 : 1));
  const tot = L.reduce((s, r) => s + (r.montant || 0), 0);
  $('#liste').innerHTML = `<div class="carte">${L.length ? L.map(r => ligneResa(r)).join('') : '<div class="vide">Aucune réservation.</div>'}</div>
   <p class="sej" style="text-align:center">${L.length} réservation${L.length > 1 ? 's' : ''}${tot ? ' · ' + xpf(tot) : ''}</p>`;
  lier();
}
APRES.resas = () => {
  dessinerListe();
  $('#q').oninput = e => { S.q = e.target.value; dessinerListe(); };
  $$('[data-f]').forEach(b => b.onclick = () => { S.filtre = b.dataset.f; $$('[data-f]').forEach(x => x.classList.toggle('actif', x === b)); dessinerListe(); });
};

function occupant(iso) {
  const R = confirmees(), hA = S.D.heureArr || '14:00', hD = S.D.heureDep || '10:00';
  let r = R.find(s => s.arrivee <= iso && s.depart > iso);
  if (!r) r = R.find(s => s.depart === iso && s.arrivee <= iso && (s.heureDepart || '') > hD);
  if (!r) { const l = ajJours(iso, 1); r = R.find(s => s.arrivee === l && s.heureArrivee && s.heureArrivee < hA); }
  return r;
}
function vCal() {
  const a = auj();
  const debut = S.mois || a.slice(0, 7) + '-01'; S.mois = debut;
  const d0 = new Date(debut + 'T12:00:00'), nj = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const bloq = new Set(S.D.bloques || []), att = resas().filter(r => r.aConfirmer && r.arrivee && r.depart);
  let cases = '<span></span>'.repeat((d0.getDay() + 6) % 7), occ = 0;
  for (let j = 1; j <= nj; j++) {
    const iso = debut.slice(0, 8) + String(j).padStart(2, '0');
    const r = occupant(iso), ac = !r && att.find(s => s.arrivee <= iso && s.depart > iso);
    const ext = !r && !ac && (S.D.ecarts || []).find(e => e.debut <= iso && e.fin > iso);
    const cls = (iso === a ? ' auj' : '') + (iso < a ? ' passe' : '') + (iso === S.jourSel ? ' sel' : '');
    if (r) {
      occ++;
      const c = canal(r.canal), deb = r.arrivee >= iso, fin = ajJours(iso, 1) >= r.depart;
      cases += `<span class="cj occ${cls}${deb ? ' deb' : ''}${fin ? ' fin' : ''}" style="--c:${esc(c.couleur)}" data-j="${iso}"><b>${j}</b><i>${esc(c.lettre)}</i></span>`;
    } else if (ac) cases += `<span class="cj att${cls}" data-j="${iso}"><b>${j}</b><i>?</i></span>`;
    else if (ext) { occ++; cases += `<span class="cj ext${cls}" data-j="${iso}"><b>${j}</b><i>?</i></span>`; }
    else if (bloq.has(iso)) { occ++; cases += `<span class="cj bloq${cls}" data-j="${iso}"><b>${j}</b></span>`; }
    else cases += `<span class="cj${cls}" data-j="${iso}"><b>${j}</b></span>`;
  }
  const fin = ajMois(debut, 1);
  const liste = resas().filter(r => r.arrivee && r.depart && r.depart > debut && r.arrivee < fin).sort((x, y) => x.arrivee < y.arrivee ? -1 : 1);
  return `<div class="mois"><button class="btn" id="mPrec">◀</button><b>${MOIS[d0.getMonth()]} ${d0.getFullYear()}</b><button class="btn" id="mSuiv">▶</button></div>
  <div class="grille">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span class="ch">${x}</span>`).join('')}${cases}</div>
  <p class="taux">Occupation : ${Math.round(occ / nj * 100)} % · <a href="#cal" id="mAuj">aujourd’hui</a></p>
  <div class="legende">${(S.D.canaux || []).map(c => `<span><span class="k" style="background:${esc(c.couleur)}"></span>${esc(c.nom)}</span>`).join('')}<span><span class="k" style="border:1.5px dashed #9ca3af"></span>A confirmer</span><span><span class="k" style="background:#d1d5db"></span>Bloqué</span></div>
  <div id="jour"></div>
  <h2>Séjours du mois (${liste.length})</h2>
  <div class="carte">${liste.length ? liste.map(r => ligneResa(r)).join('') : '<div class="vide">Aucun séjour ce mois-ci.</div>'}</div>`;
}
APRES.cal = () => {
  const aller = n => { S.mois = ajMois(S.mois, n); S.jourSel = null; rendre(); };
  $('#mPrec').onclick = () => aller(-1); $('#mSuiv').onclick = () => aller(1);
  $('#mAuj').onclick = e => { e.preventDefault(); S.mois = null; S.jourSel = null; rendre(); };
  // glisser à gauche / à droite pour changer de mois
  let x0 = null; const g = $('.grille');
  g.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
  g.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) aller(dx < 0 ? 1 : -1); });
  $$('.cj[data-j]').forEach(el => el.onclick = () => {
    const iso = el.dataset.j; S.jourSel = iso;
    $$('.cj.sel').forEach(x => x.classList.remove('sel')); el.classList.add('sel');
    const r = occupant(iso) || resas().find(s => s.aConfirmer && s.arrivee <= iso && s.depart > iso);
    const e = !r && (S.D.ecarts || []).find(x => x.debut <= iso && x.fin > iso);
    $('#jour').innerHTML = `<h2>${djour(iso)}</h2><div class="carte">${r ? ligneResa(r) : e ? `<div class="vide">Réservé sur ${esc(e.canal)}, pas encore saisi dans le logiciel.</div>` : (S.D.bloques || []).includes(iso) ? '<div class="vide">Date bloquée (non proposée à la vente).</div>' : `<div class="vide">Libre${iso >= auj() ? ` · <a href="#projet" data-arr="${iso}">saisir un projet</a>` : ''}</div>`}</div>`;
    lier();
    const p = $('[data-arr]'); if (p) p.onclick = () => { S.projetArr = p.dataset.arr; };
  });
  lier();
};

function vResa(id) {
  const r = parId(id);
  if (!r) return '<div class="vide">Réservation introuvable (supprimée ?).</div>';
  const kv = (k, v) => v === '' || v == null ? '' : `<div class="kv"><span>${k}</span><span>${v}</span></div>`;
  const tel = (r.telephone || '').replace(/[^\d+]/g, '');
  const o = r.occupants + ' (' + r.adultes + ' adulte' + (r.adultes > 1 ? 's' : '') + (r.enfants ? ', ' + r.enfants + ' enfant' + (r.enfants > 1 ? 's' : '') : '') + ')' + (r.litBebe === 'Oui' ? ' + lit bébé' : '');
  return `<button class="retour" onclick="history.back()">‹ Retour</button>
  <div class="fiche"><h3>${client(r)}</h3><div style="margin-top:4px">${pill(r)} ${r.numero ? '<span class="sej">N° ' + esc(r.numero) + '</span>' : ''}${r.off ? ' <span class="off">OFF</span>' : ''}</div>
  ${tel || r.email ? `<div class="actions">${tel ? `<a href="tel:${esc(tel)}">📞 Appeler</a><a href="https://wa.me/${esc(tel.replace('+', ''))}">💬 WhatsApp</a>` : ''}${r.email ? `<a href="mailto:${esc(r.email)}">✉️ E-mail</a>` : ''}</div>` : ''}
  <div class="bloc">
   ${kv('Arrivée', djour(r.arrivee) + (r.heureArrivee ? ' à ' + esc(r.heureArrivee) : '') + (r.checkinAnt ? ' <span class="st st-Partiel">anticipée</span>' : ''))}
   ${kv('Départ', djour(r.depart) + (r.heureDepart ? ' à ' + esc(r.heureDepart) : '') + (r.checkoutTard ? ' <span class="st st-Partiel">tardif</span>' : ''))}
   ${kv('Nuits', nuits(r))}${kv('Occupants', esc(o))}
   ${kv('Pays', esc(r.origine))}${kv('Téléphone', esc(r.telephone))}${kv('E-mail', esc(r.email))}
  </div>
  <div class="bloc">
   ${kv('Montant', xpf(r.montant))}${kv('Reçu', xpf(r.recu))}${kv('Solde dû', r.solde > 0 ? '<b>' + xpf(r.solde) + '</b>' : r.aConfirmer ? '' : '0 F')}
   ${kv('Règlement', reg(r))}${kv('Mode de paiement', esc(r.modePaiement))}
   ${r.alerte ? kv('Alerte', '<span class="urgent">' + esc(r.alerte) + '</span>') : ''}
  </div>
  <div class="bloc">
   ${kv('Réservé le', dfr(r.dateResa))}${kv('Référence', esc(r.reference))}
   ${r.aConfirmer ? '' : kv('Livret d’accueil', /airbnb|team/i.test(r.canal) ? 'sans objet' : r.livret ? 'envoyé ✓' : 'à envoyer')}
   ${r.aConfirmer ? '' : kv('Fiche ménage', r.fiche ? 'envoyée ✓' : 'à envoyer')}
  </div>
  ${r.commentaires ? `<div class="bloc"><div class="com">${esc(r.commentaires)}</div></div>` : ''}
  <p class="sej" style="text-align:center;margin-top:14px">Consultation seule : les modifications se font dans le logiciel.</p></div>`;
}

// ---------- projet de réservation ----------
function vProjet() {
  const a = auj(), arr = S.projetArr || '';
  const ok = S.envoye ? `<div class="envoye">✅ Projet envoyé : il apparaîtra dans « A confirmer » au prochain relevé du logiciel.</div>` : '';
  S.envoye = false;
  return `<h2>Projet de réservation</h2>${ok}
  <form id="fProjet" class="form" autocomplete="off">
   <div class="deux"><div><label>Prénom</label><input id="pPrenom"></div><div><label>Nom</label><input id="pNom"></div></div>
   <div class="deux"><div><label>Arrivée</label><input type="date" id="pArr" min="${a}" value="${esc(arr)}" required></div><div><label>Départ</label><input type="date" id="pDep" min="${a}" value="${arr ? ajJours(arr, 1) : ''}" required></div></div>
   <div class="deux"><div><label>Adultes</label><input type="number" id="pAd" min="1" max="20" value="2" inputmode="numeric"></div><div><label>Enfants</label><input type="number" id="pEnf" min="0" max="20" value="0" inputmode="numeric"></div></div>
   <div class="deux"><div><label>Téléphone</label><input type="tel" id="pTel"></div><div><label>E-mail</label><input type="email" id="pMail"></div></div>
   <label>Info (facultatif)</label><textarea id="pMsg" maxlength="1500" placeholder="Prix convenu, provenance, demande particulière…"></textarea>
   <p class="aide" id="pDispo"></p>
   <button class="btn prim plein" id="pEnv" style="margin-top:14px">Envoyer la demande</button>
   <p class="aide">${S.D.demandeUrl ? 'Envoyée par e-mail sur le Gmail de réservation, puis mise par le logiciel dans « A confirmer ».' : 'Prépare un e-mail vers ' + esc(S.D.emailResa || 'l’adresse de réservation') + ' (le script Google du site n’est pas encore configuré).'}</p>
  </form>`;
}
function conflit(arr, dep) {
  return confirmees().find(r => r.arrivee < dep && r.depart > arr) || (S.D.bloques || []).find(d => d >= arr && d < dep);
}
APRES.projet = () => {
  S.projetArr = '';
  const maj = () => {
    const arr = $('#pArr').value, dep = $('#pDep').value, p = $('#pDispo');
    if (arr && (!dep || dep <= arr)) $('#pDep').value = ajJours(arr, 1);
    const d = $('#pDep').value; if (!arr || !d) { p.textContent = ''; return; }
    const n = Math.round((new Date(d) - new Date(arr)) / 864e5), c = conflit(arr, d);
    p.innerHTML = `${n} nuit${n > 1 ? 's' : ''} · ` + (c ? `<span class="urgent">⚠️ ${typeof c === 'string' ? 'date bloquée le ' + dcourt(c) : 'déjà réservé (' + client(c) + ', ' + dcourt(c.arrivee) + ' → ' + dcourt(c.depart) + ')'}</span>` : '✅ libre');
  };
  $('#pArr').onchange = maj; $('#pDep').onchange = maj; maj();
  $('#fProjet').onsubmit = async e => {
    e.preventDefault();
    const x = {
      id: (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)),
      source: 'mobile', lang: 'fr', total: 0,
      prenom: $('#pPrenom').value.trim(), nom: $('#pNom').value.trim(),
      arrivee: $('#pArr').value, depart: $('#pDep').value,
      adultes: +$('#pAd').value || 0, enfants: +$('#pEnf').value || 0,
      tel: $('#pTel').value.trim(), email: $('#pMail').value.trim(), message: $('#pMsg').value.trim(),
    };
    if (!x.nom && !x.prenom) return toast('Indiquez au moins un nom ou un prénom.', true);
    if (!x.arrivee || !x.depart || x.depart <= x.arrivee) return toast('Dates invalides.', true);
    const b = $('#pEnv'); b.disabled = true; b.textContent = 'Envoi…';
    try {
      if (!S.D.demandeUrl) throw new Error('pas de script');
      const r = await fetch(S.D.demandeUrl, { method: 'POST', body: JSON.stringify(x) });
      const j = await r.json().catch(() => ({ ok: r.ok }));
      if (!j.ok) throw new Error(j.erreur || 'refusé');
      S.envoye = true; rendre();
    } catch (err) {
      if (err.message !== 'pas de script' && !navigator.onLine) toast('Pas de connexion : réessayez plus tard.', true);
      else if (S.D.emailResa) {
        // repli : e-mail préparé dans l'appli de messagerie du téléphone
        const corps = `Projet de réservation (appli mobile)\n\nPrénom : ${x.prenom}\nNom : ${x.nom}\nArrivée : ${x.arrivee}\nDépart : ${x.depart}\nAdultes : ${x.adultes}\nEnfants : ${x.enfants}\nTéléphone : ${x.tel}\nE-mail : ${x.email}\n\n${x.message}`;
        location.href = `mailto:${encodeURIComponent(S.D.emailResa)}?subject=${encodeURIComponent('Projet de réservation — ' + (x.prenom + ' ' + x.nom).trim() + ' — ' + dfr(x.arrivee))}&body=${encodeURIComponent(corps)}`;
        if (err.message !== 'pas de script') toast('Envoi direct impossible (' + err.message + ') : e-mail préparé à la place.', true);
      } else toast('Envoi impossible : ' + err.message, true);
    } finally { b.disabled = false; b.textContent = 'Envoyer la demande'; }
  };
};

// ---------- Inventaire Stocks (v3.56) ----------
// Quantités comptées à une date, envoyées au logiciel par le script Google du site.
// La prévision est recalculée ici tout de suite, même PC éteint (même calcul que
// projeterStock dans stocks.go : les garder identiques).
const CLE_INV = 'gmplh.inventaire'; // comptages envoyés, par consommable : { q, d, t }
const inventaireEnvoye = () => { try { return JSON.parse(localStorage.getItem(CLE_INV)) || {}; } catch (e) { return {}; } };
// comptage envoyé que le logiciel n'a pas encore relevé
const stockEnAttente = a => { const x = inventaireEnvoye()[a.cle]; return x && (a.saisi || '') < x.t ? x : null; };
const arr2 = x => Math.round(x * 100) / 100;
const qte = x => String(arr2(x)).replace('.', ',');
const lireQte = s => { s = String(s).replace(/\s/g, '').replace(',', '.'); return s === '' ? null : /^\d+(\.\d+)?$/.test(s) ? arr2(Number(s)) : NaN; };
function projeterStock(a, quantite, date) {
  const p = { quantite, date, estime: quantite, epuise: '', couvert: '', manque: 0 };
  if (a.linge) return p;
  const t = auj(); let reste = quantite, dernier = '';
  for (const s of S.D.stocks.sejours) {
    const x = s.q[a.cle] || 0;
    if (s.a < date || x <= 0) continue;
    reste = arr2(reste - x); dernier = s.a;
    if (s.a <= t) p.estime = Math.max(0, reste);
    if (reste < 0 && !p.epuise) p.epuise = s.a;
  }
  p.manque = Math.max(0, -reste);
  if (!p.epuise) { if (quantite <= 0) p.epuise = date; else p.couvert = dernier; }
  return p;
}
// état d'un consommable : saisie en cours, sinon inventaire envoyé mais pas encore
// relevé, sinon ce que connaît le logiciel
function stockActuel(a) {
  const B = S.inv, v = lireQte(B.q[a.cle] ?? ''), env = stockEnAttente(a);
  if (v !== null && !isNaN(v) && B.date) return { ...projeterStock(a, v, B.date), saisie: true };
  if (env) return { ...projeterStock(a, env.q, env.d), attente: true };
  return a.quantite === null || a.quantite === undefined ? null : projeterStock(a, a.quantite, a.date);
}
function ligneStock(a) {
  const p = stockActuel(a);
  if (!p) return '<span class="sej">jamais compté</span>';
  const quoi = p.saisie ? 'Saisie en cours' : `${qte(p.quantite)} le ${dcourt(p.date)}${p.attente ? ' (envoyé)' : ''}${a.linge || p.estime === p.quantite ? '' : ` · reste environ ${qte(p.estime)}`}`;
  const fin = a.linge ? 'linge réutilisé, non consommé' : p.epuise ? (p.epuise <= auj() ? `<span class="urgent">épuisé depuis le ${dfr(p.epuise)}</span>` : `<b>épuisé le ${dfr(p.epuise)}</b>`) + (p.manque > 0 ? ` · à racheter : ${qte(p.manque)}` : '') : p.couvert ? `suffisant jusqu'à la dernière arrivée connue (${dfr(p.couvert)})` : 'suffisant, aucune arrivée à venir';
  return `<span class="sej">${quoi}</span><br>${fin}`;
}
function vStocks() {
  const K = S.D.stocks;
  if (!K) return `<h2>Inventaire Stocks</h2><div class="carte"><div class="vide">Disponible après la prochaine publication du logiciel (v3.56 ou plus).</div></div>`;
  if (!S.inv || !Object.values(S.inv.q).some(Boolean)) S.inv = { date: auj(), q: {} };
  const B = S.inv, attente = K.articles.map(stockEnAttente).filter(Boolean).map(x => x.t).sort().pop();
  return `<h2>Inventaire Stocks</h2>
  ${attente ? `<div class="envoye">✅ Inventaire envoyé le ${new Date(attente).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Le logiciel le prendra en compte à son prochain relevé, PC allumé.</div>` : ''}
  <form id="fInv" class="form" autocomplete="off">
   <label for="iDate">Date de l'inventaire</label><input type="date" id="iDate" max="${auj()}" value="${esc(B.date)}" required>
   <p class="aide">Compte ce qui reste vraiment. Laisse vide ce que tu n'as pas compté.</p>
   <div class="carte" style="margin-top:12px">${K.articles.map(a => `<div class="ligne stk"><label class="corps" for="i_${esc(a.cle)}"><b>${esc(a.nom)}</b> <span class="sej">(${esc(a.unite)})</span><span class="prev" data-prev="${esc(a.cle)}">${ligneStock(a)}</span></label><input id="i_${esc(a.cle)}" data-inv="${esc(a.cle)}" inputmode="decimal" placeholder="Qté" value="${esc(B.q[a.cle] ?? '')}"></div>`).join('')}</div>
   <button class="btn prim plein" id="iEnv" style="margin-top:14px" ${S.D.demandeUrl ? '' : 'disabled'}>Enregistrer l'inventaire</button>
   <p class="aide">${S.D.demandeUrl ? 'Compte avant l’arrivée des clients : les séjours qui arrivent le jour de l’inventaire ou après sont déduits du stock.' : 'Envoi impossible : le script Google du site n’est pas configuré (logiciel : Paramètres › Site web).'}</p>
  </form>`;
}
const b64url = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
APRES.stocks = () => {
  if (!$('#fInv')) return;
  const B = S.inv, prevoir = () => S.D.stocks.articles.forEach(a => { $(`[data-prev="${a.cle}"]`).innerHTML = ligneStock(a); });
  $('#iDate').onchange = e => { B.date = e.target.value; prevoir(); };
  $$('[data-inv]').forEach(i => i.oninput = () => { B.q[i.dataset.inv] = i.value; prevoir(); });
  $('#fInv').onsubmit = async e => {
    e.preventDefault();
    const q = {}, lignes = [];
    for (const a of S.D.stocks.articles) {
      const v = lireQte(B.q[a.cle] ?? '');
      if (v === null) continue;
      if (isNaN(v) || v > 100000) return toast('Quantité invalide : ' + a.nom, true);
      q[a.cle] = v; lignes.push(a.nom + ' : ' + qte(v) + ' ' + a.unite);
    }
    if (!lignes.length) return toast('Saisis au moins une quantité.', true);
    if (!B.date || B.date > auj()) return toast('Date d’inventaire invalide.', true);
    const b = $('#iEnv'); b.disabled = true; b.textContent = 'Envoi…';
    try {
      // à la seconde, comme le logiciel (comparaison des instants de saisie)
      const t = new Date().toISOString().slice(0, 19) + 'Z', enc = new TextEncoder();
      const corps = b64url(enc.encode(JSON.stringify({ t, d: B.date, q })));
      const cle = await crypto.subtle.importKey('raw', b64(S.D.stocks.cle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sig = b64url(new Uint8Array(await crypto.subtle.sign('HMAC', cle, enc.encode(corps))));
      const r = await fetch(S.D.demandeUrl, { method: 'POST', body: JSON.stringify({
        id: 'inv-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)),
        source: 'mobile', lang: 'fr', total: 0, adultes: 1, nom: 'Inventaire stocks', arrivee: B.date, depart: ajJours(B.date, 1),
        message: '[Inventaire] du ' + dfr(B.date) + '\n' + lignes.join('\n') + '\n#INV:' + corps + '.' + sig }) });
      const j = await r.json().catch(() => ({ ok: r.ok }));
      if (!j.ok) throw new Error(j.erreur || 'refusé');
      const env = inventaireEnvoye();
      for (const k in q) env[k] = { q: q[k], d: B.date, t };
      try { localStorage.setItem(CLE_INV, JSON.stringify(env)); } catch (x) { }
      S.inv = null; rendre(); scrollTo(0, 0); toast('Inventaire envoyé au logiciel.');
    } catch (x) {
      b.disabled = false; b.textContent = 'Enregistrer l\'inventaire';
      toast(navigator.onLine ? 'Envoi impossible : ' + x.message : 'Pas de connexion : ta saisie est gardée, réessaie plus tard.', true);
    }
  };
};

// ---------- réponse à un prospect, composée sur le téléphone (v2.65) ----------
// Même logique que le logiciel (prospects_reponse.go) : dates lues dans
// l'e-mail, prix Direct du site (nuits + ménage), dates proches libres — ou
// autres week-ends libres (vendredi et samedi soir) si la demande portait sur
// un week-end —, réponses aux questions courantes, renvoi vers le site.
// Fonctionne PC éteint, avec le calendrier de la dernière publication.
const MOIS_NOMS = {
  janvier: 1, janv: 1, january: 1, jan: 1,
  'février': 2, fevrier: 2, 'févr': 2, fevr: 2, 'fév': 2, fev: 2, february: 2, feb: 2,
  mars: 3, march: 3, mar: 3, avril: 4, avr: 4, april: 4, apr: 4, mai: 5, may: 5,
  juin: 6, june: 6, jun: 6, juillet: 7, juil: 7, july: 7, jul: 7,
  'août': 8, aout: 8, august: 8, aug: 8, septembre: 9, sept: 9, september: 9, sep: 9,
  octobre: 10, oct: 10, october: 10, novembre: 11, nov: 11, november: 11,
  'décembre': 12, decembre: 12, 'déc': 12, dec: 12, december: 12,
};
const R_MOIS = String.raw`(janvier|janv|january|jan|février|fevrier|févr|fevr|fév|fev|february|feb|mars|march|mar|avril|avr|april|apr|mai|may|juin|june|jun|juillet|juil|july|jul|août|aout|august|aug|septembre|sept|september|sep|octobre|october|oct|novembre|november|nov|décembre|decembre|december|déc|dec)\.?`;
const R_JOUR = String.raw`(\d{1,2})(?:er|ème|eme|st|nd|rd|th)?`;
const R_AN = String.raw`(?:\s+(\d{4}))?`;
const R_SEP = String.raw`\s*(?:au|-|–|—|à|a|to|till|until|through|jusqu'au|jusqu’au|et le|and)\s*`;
const RE_R = {
  plageJJMois: new RegExp(String.raw`\b` + R_JOUR + R_SEP + R_JOUR + String.raw`\s+(?:de\s+)?` + R_MOIS + R_AN + String.raw`\b`, 'i'),
  plageMoisJJ: new RegExp(String.raw`\b` + R_MOIS + String.raw`\s+` + R_JOUR + R_SEP + R_JOUR + String.raw`(?:,?\s+(\d{4}))?\b`, 'i'),
  jjMois: new RegExp(String.raw`\b` + R_JOUR + String.raw`\s+(?:de\s+)?` + R_MOIS + R_AN + String.raw`\b`, 'gi'),
  moisJJ: new RegExp(String.raw`\b` + R_MOIS + String.raw`\s+` + R_JOUR + String.raw`(?:,?\s+(\d{4}))?\b`, 'gi'),
  num: /\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?\b/g,
  duree: /\b(\d{1,2}|une|deux|trois|one|two|three)\s*(nuits?|nights?|jours|days|semaines?|weeks?)\b/i,
  adultes: /\b(\d{1,2})\s*(adultes?|adults?)\b/i,
  enfants: /\b(\d{1,2})\s*(enfants?|children|kids?|bébés?|babies|baby)\b/i,
  personnes: /\b(\d{1,2})\s*(personnes?|pers\.?|people|persons?|guests?|voyageurs?|travell?ers?)\b/i,
  motsEN: /\b(the|and|we|would|you|your|is|are|available|please|thank|thanks|hello|hi|dear|looking|stay|our|for|with|price)\b/gi,
  motsFR: /\b(le|la|les|et|nous|vous|est|sont|disponible|merci|bonjour|séjour|sejour|pour|avec|prix|une|des|je)\b/gi,
  motsResa: /(dispo|libre|prix|tarif|co[uû]t|combien|r[ée]serv|available|availability|price|rate|cost|how much|book|dates?)/i,
};
const SUJETS_FAQ = [
  ['capacite', /(combien de (personnes|voyageurs|chambres|lits)|chambres?|couchages?|\blits?\b|capacit|bedrooms?|\bbeds?\b|how many (people|guests))/i],
  ['horaires', /(check.?in|check.?out|heure d.arriv|heure de d[ée]part|arriver t[ôo]t|partir tard|arrival time|departure time|early arrival|late departure)/i],
  ['menage', /(m[ée]nage|cleaning)/i],
  ['piscine', /(piscine|\bpool\b)/i],
  ['kayak', /(kayaks?|paddle|canoe|pirogue)/i],
  ['wifi', /(wi.?fi|internet|fibre|connexion)/i],
  ['bbq', /(bbq|barbecue|barbec|grill)/i],
  ['bebe', /(b[ée]b[ée]|lit parapluie|chaise haute|baby|crib|cot\b|high chair|toddler)/i],
  ['lagon', /(plage|lagon|snorkel|requins?|beach|lagoon|sharks?|swim)/i],
  ['paiement', /(acompte|arrhes|paiement|payer|r[èe]glement|annulation|annuler|deposit|payment|pay\b|cancel)/i],
];
// dates en UTC, manipulées en AAAA-MM-JJ
const rIso = t => new Date(t).toISOString().slice(0, 10);
const rT = iso => Date.parse(iso + 'T00:00:00Z');
const rPlus = (iso, n) => rIso(rT(iso) + n * 864e5);
const rEcart = (a, b) => Math.round((rT(b) - rT(a)) / 864e5);
const rJourSem = iso => new Date(rT(iso)).getUTCDay();
function rValide(a, m, j) {
  if (m < 1 || m > 12 || j < 1 || j > 31) return null;
  const t = Date.UTC(a, m - 1, j);
  return new Date(t).getUTCDate() === j ? rIso(t) : null;
}
function rAnnee(s, m, j, auj) {
  if (!s) { let a = +auj.slice(0, 4); if (Date.UTC(a, m - 1, j) < rT(auj) - 864e5) a++; return a; }
  let a = +s; if (a < 100) a += 2000; return a;
}
const rCredible = (a, b) => { const n = rEcart(a, b); return n >= 1 && n <= 60; };
function rDuree(bas) {
  const m = bas.match(RE_R.duree); if (!m) return 0;
  let n = parseInt(m[1], 10); if (isNaN(n)) n = { une: 1, one: 1, deux: 2, two: 2, trois: 3, three: 3 }[m[1]];
  const u = m[2];
  if (u.startsWith('semaine') || u.startsWith('week')) n *= 7;
  else if ((u === 'jours' || u === 'days') && n > 1) n--;
  return n >= 1 && n <= 60 ? n : 0;
}
const rMois = s => MOIS_NOMS[s.replace(/\.$/, '')];
function datesDemandees(txt, auj) {
  const bas = txt.toLowerCase();
  let m = bas.match(RE_R.plageJJMois);
  if (m) {
    const j1 = +m[1], j2 = +m[2], mo = rMois(m[3]), a = rAnnee(m[4], mo, j2, auj);
    let m1 = mo, a1 = a; if (j1 > j2) { m1--; if (m1 === 0) { m1 = 12; a1 = a - 1; } }
    const d1 = rValide(a1, m1, j1), d2 = rValide(a, mo, j2);
    if (d1 && d2 && rCredible(d1, d2)) return [d1, d2];
  }
  m = bas.match(RE_R.plageMoisJJ);
  if (m) {
    const mo = rMois(m[1]), j1 = +m[2], j2 = +m[3];
    if (j2 > j1) {
      const a = rAnnee(m[4], mo, j1, auj), d1 = rValide(a, mo, j1), d2 = rValide(a, mo, j2);
      if (d1 && d2 && rCredible(d1, d2)) return [d1, d2];
    }
  }
  const ms = [];
  for (const x of bas.matchAll(RE_R.jjMois)) { const j = +x[1], mo = rMois(x[2]), d = rValide(rAnnee(x[3], mo, j, auj), mo, j); if (d) ms.push([x.index, d]); }
  for (const x of bas.matchAll(RE_R.moisJJ)) { const mo = rMois(x[1]), j = +x[2], d = rValide(rAnnee(x[3], mo, j, auj), mo, j); if (d) ms.push([x.index, d]); }
  for (const x of bas.matchAll(RE_R.num)) {
    let j = +x[1], mo = +x[2]; if (mo > 12 && j <= 12) [j, mo] = [mo, j];
    const d = rValide(rAnnee(x[3], mo, j, auj), mo, j); if (d) ms.push([x.index, d]);
  }
  ms.sort((a, b) => a[0] - b[0]);
  const vues = [];
  for (const [, d] of ms) if (d >= auj && !vues.includes(d)) vues.push(d);
  if (vues.length >= 2) { let [d1, d2] = vues; if (d2 < d1) [d1, d2] = [d2, d1]; if (rCredible(d1, d2)) return [d1, d2]; }
  if (vues.length >= 1) { const n = rDuree(bas); if (n > 0) return [vues[0], rPlus(vues[0], n)]; }
  return null;
}
function voyageursDemandes(txt) {
  let m = txt.match(RE_R.adultes);
  if (m) { let n = +m[1]; const e = txt.match(RE_R.enfants); if (e) n += +e[1]; return n; }
  m = txt.match(RE_R.personnes); return m ? +m[1] : 0;
}
const anglaisProbable = t => (t.match(RE_R.motsEN) || []).length > (t.match(RE_R.motsFR) || []).length;
function questionsPosees(txt) {
  const out = []; let c = '';
  for (const ch of txt) {
    c += ch;
    if (ch === '?') {
      let q = c.trim(); const corps = q.slice(0, -1);
      const i = Math.max(corps.lastIndexOf('.'), corps.lastIndexOf('!'), corps.lastIndexOf('\n'));
      if (i >= 0) q = q.slice(i + 1).trim();
      if ([...q].length > 3) out.push(q);
      c = '';
    } else if (ch === '\n' && (c.match(/\n/g) || []).length > 3) c = '';
  }
  return out;
}
// calendrier du site (prix Direct nuit par nuit)
function rOffre(K, arr, dep) {
  const o = { arr, dep, nuits: 0, prix: 0, total: 0 };
  if (arr < K.auj) return [o, false, false];
  for (let t = arr; t < dep; t = rPlus(t, 1)) {
    if (!(t in K.nuits)) return [o, false, true];
    const p = K.nuits[t]; if (p <= 0) return [o, false, false];
    o.nuits++; o.prix += p;
  }
  if (!o.nuits) return [o, false, false];
  if (o.nuits === 1 && rMin2(K, arr)) return [o, false, false];
  // v2.69 : remise long séjour sur les nuits (hors ménage), arrondie à 100 F
  const pal = (K.remLong || []).find(x => o.nuits >= x.n);
  o.taux = pal ? pal.t : 0; o.remise = Math.round(o.prix * o.taux / 100) * 100;
  o.total = o.prix - o.remise + K.menage;
  return [o, true, false];
}
const rMin2 = (K, arr) => K.delai1 > 0 && rEcart(K.auj, arr) > K.delai1 && !!(K.types || {})[arr];
function rAlternatives(K, arr, dep) {
  const n = rEcart(arr, dep), out = [];
  const chev = o => out.some(x => o.arr < x.dep && x.arr < o.dep);
  for (let off = 1; off <= 21 && out.length < 3; off++) for (const s of [-off, off]) {
    const a = rPlus(arr, s); if (a < K.auj) continue;
    const [o, ok] = rOffre(K, a, rPlus(a, n)); if (ok && !chev(o) && out.length < 3) out.push(o);
  }
  return out.sort((a, b) => a.arr < b.arr ? -1 : 1);
}
function demandeWeekend(arr, dep) {
  const n = rEcart(arr, dep); if (n < 1 || n > 3) return false;
  for (let t = arr; t < dep; t = rPlus(t, 1)) { const w = rJourSem(t); if (w === 5 || w === 6) return true; }
  return false;
}
function rWeekends(K, arr) {
  let ven = arr;
  while (rJourSem(ven) !== 5) ven = rPlus(ven, rJourSem(ven) === 6 || rJourSem(ven) === 0 ? -1 : 1);
  const out = [];
  for (let k = 1; k <= 8 && out.length < 3; k++) for (const s of [-k, k]) {
    const v = rPlus(ven, 7 * s); if (v < K.auj || out.length >= 3) continue;
    const [o, ok] = rOffre(K, v, rPlus(v, 2)); if (ok) out.push(o);
  }
  return out.sort((a, b) => a.arr < b.arr ? -1 : 1);
}
// textes
const R_JOURS = { fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const R_MOISL = { fr: MOIS, en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
function rDateTxt(iso, en) {
  const d = new Date(rT(iso)), lg = en ? 'en' : 'fr', js = R_JOURS[lg][d.getUTCDay()], ms = R_MOISL[lg][d.getUTCMonth()];
  return en ? `${js}, ${ms} ${d.getUTCDate()}, ${d.getUTCFullYear()}` : `${js} ${d.getUTCDate()} ${ms} ${d.getUTCFullYear()}`;
}
const rMillier = (x, dec = 0) => { const [e, f] = Math.abs(x).toFixed(dec).split('.'); return (x < 0 ? '-' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? ',' + f : ''); };
function composerReponse(txt, sujet, prenom) {
  const K = S.D.repKit, tout = (sujet || '') + '\n' + txt, en = anglaisProbable(tout);
  const tr = (fr, e) => en ? e : fr;
  const prix = x => {
    let s = rMillier(x) + ' XPF';
    if (K.taux > 0) { let e = rMillier(Math.round(x / K.taux * 100) / 100, 2); if (en) e = e.replace(',', '.'); s += en ? ` (about ${e} EUR)` : ` (environ ${e} €)`; }
    return s;
  };
  const sej = o => { const n = o.nuits, pl = n > 1 ? 's' : ''; return en ? `from ${rDateTxt(o.arr, 1)} to ${rDateTxt(o.dep, 1)} (${n} night${pl})` : `du ${rDateTxt(o.arr)} au ${rDateTxt(o.dep)} (${n} nuit${pl})`; };
  const b = [];
  b.push('Ia Orana' + (prenom ? ' ' + prenom : '') + ',');
  b.push(tr(`Merci beaucoup pour votre message et pour l'intérêt que vous portez à la ${K.maison} !`, `Thank you very much for your message and your interest in the ${K.maison}!`));
  const dd = datesDemandees(tout, K.auj);
  let resume = '';
  if (dd) {
    const [arr, dep] = dd, [o, ok, hors] = rOffre(K, arr, dep), demande = sej({ arr, dep, nuits: rEcart(arr, dep) });
    if (ok) {
      resume = '✅ Libre ' + demande + ' : ' + prix(o.total);
      if (o.remise > 0) { const pc = Math.round(o.taux * 100);
        b.push(tr(`Bonne nouvelle : la maison est disponible ${demande}. Le prix de ce séjour est de ${prix(o.total)}, ménage de fin de séjour compris (${rMillier(o.prix)} XPF pour les nuits, remise long séjour de −${pc} % soit −${rMillier(o.remise)} XPF, et ${rMillier(K.menage)} XPF de ménage).`,
          `Good news: the house is available ${demande}. The price for this stay is ${prix(o.total)}, end-of-stay cleaning included (${rMillier(o.prix)} XPF for the nights, long-stay discount of −${pc}% i.e. −${rMillier(o.remise)} XPF, and ${rMillier(K.menage)} XPF for cleaning).`));
      } else
      b.push(tr(`Bonne nouvelle : la maison est disponible ${demande}. Le prix de ce séjour est de ${prix(o.total)}, ménage de fin de séjour compris (${rMillier(o.prix)} XPF pour les nuits et ${rMillier(K.menage)} XPF de ménage).`,
        `Good news: the house is available ${demande}. The price for this stay is ${prix(o.total)}, end-of-stay cleaning included (${rMillier(o.prix)} XPF for the nights and ${rMillier(K.menage)} XPF for cleaning).`));
    } else if (hors) {
      resume = '⏳ Dates pas encore ouvertes sur le site';
      b.push(tr(`Pour votre séjour ${demande}, les dates ne sont pas encore ouvertes à la réservation sur le site : je reviens vers vous très vite avec le prix exact.`,
        `For your stay ${demande}, these dates are not open for booking on the website yet: I'll get back to you very soon with the exact price.`));
    } else {
      let alt = rAlternatives(K, arr, dep), propo = tr(' Je peux en revanche vous proposer ces dates proches, pour la même durée :', ' I can however offer you these nearby dates, for the same length of stay:');
      if (demandeWeekend(arr, dep)) {
        const w = rWeekends(K, arr);
        if (w.length) { alt = w; propo = tr(' Je peux en revanche vous proposer ces autres week-ends libres (nuits du vendredi et du samedi) :', ' I can however offer you these other free weekends (Friday and Saturday nights):'); }
      }
      let intro = tr(`Malheureusement, la maison n'est pas disponible ${demande}.`, `Unfortunately, the house is not available ${demande}.`);
      if ((o.nuits === 1 || rEcart(arr, dep) === 1) && rMin2(K, arr)) intro = tr('Pour cette date, la maison se réserve pour 2 nuits minimum (week-end ou vacances).', 'For this date, the house is booked for a minimum of 2 nights (weekend or holidays).');
      resume = '⛔ Pas libre ' + demande + (alt.length ? ' · ' + alt.length + ' proposition(s)' : '');
      if (alt.length) b.push([intro + propo, ...alt.map(x => '• ' + sej(x) + tr(' : ', ': ') + prix(x.total) + tr(', ménage compris', ', cleaning included'))].join('\n'));
      else b.push(intro + tr(' Je n\'ai pas trouvé de dates libres proches pour la même durée, mais le calendrier du site montre toutes les disponibilités à jour.', ' I couldn\'t find free dates close by for the same length of stay, but the website calendar shows all up-to-date availability.'));
    }
  } else {
    resume = '❔ Dates non trouvées dans le message';
    b.push(tr('Pour vous indiquer les disponibilités et le prix exact, pourriez-vous me préciser vos dates d\'arrivée et de départ ainsi que le nombre de voyageurs ? Vous pouvez aussi consulter directement le calendrier et les prix sur le site de la maison.',
      'To give you availability and the exact price, could you let me know your arrival and departure dates and the number of guests? You can also check the calendar and prices directly on the house website.'));
  }
  if (voyageursDemandes(tout) > K.capacite) b.push(tr(`Petite précision : la maison accueille jusqu'à ${K.capacite} voyageurs.`, `Please note that the house welcomes up to ${K.capacite} guests.`));
  const rep = (en ? K.faqEn : K.faqFr) || {};
  const faq = SUJETS_FAQ.filter(([c, re]) => rep[c] && re.test(txt)).map(([c]) => '• ' + rep[c]);
  if (faq.length) b.push(tr('Pour répondre à vos questions :', 'To answer your questions:') + '\n' + faq.join('\n'));
  const reste = questionsPosees(txt).filter(q => !(RE_R.motsResa.test(q) || SUJETS_FAQ.some(([c, re]) => rep[c] && re.test(q))))
    .map(q => '[À compléter avant envoi : réponse à « ' + q.trim() + ' »]');
  if (reste.length) b.push(reste.join('\n'));
  b.push(tr('Vous pouvez réserver directement sur le site de la maison, où le calendrier et les prix sont toujours à jour : ' + K.site, 'You can book directly on the house website, where the calendar and prices are always up to date: ' + K.site));
  b.push(tr('Au plaisir de vous accueillir à Moorea !', 'I look forward to welcoming you to Moorea!'));
  if (K.signature) b.push(K.signature);
  let suj = (sujet || '').trim() || K.maison; if (!/^re:/i.test(suj)) suj = 'Re: ' + suj;
  return { sujet: suj, texte: b.join('\n\n'), resume, reste: reste.length };
}
// ouverture dans Gmail : appli Gmail si possible, sinon messagerie du téléphone
const estIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const estAndroid = () => /Android/i.test(navigator.userAgent);
function lienGmailNouveau(to, su, body) {
  const q = `subject=${encodeURIComponent(su)}&body=${encodeURIComponent(body)}`;
  if (estIOS()) return `googlegmail:///co?to=${encodeURIComponent(to)}&${q}`;
  if (estAndroid()) {
    const web = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(su)}&body=${encodeURIComponent(body)}`;
    return `intent://${encodeURIComponent(to)}?${q}#Intent;scheme=mailto;package=com.google.android.gm;S.browser_fallback_url=${encodeURIComponent(web)};end`;
  }
  return `mailto:${encodeURIComponent(to)}?${q}`;
}
function lienGmailAppli() {
  if (estIOS()) return 'googlegmail://';
  if (estAndroid()) return 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.google.android.gm;S.browser_fallback_url=' + encodeURIComponent('https://mail.google.com/mail/#drafts') + ';end';
  return 'https://mail.google.com/mail/' + (S.D.gmail ? '?authuser=' + encodeURIComponent(S.D.gmail) : '') + '#drafts';
}
const mailtoSimple = (to, su, body) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(su)}&body=${encodeURIComponent(body)}`;
async function copier(t) {
  try { await navigator.clipboard.writeText(t); toast('Réponse copiée : collez-la dans Gmail.'); }
  catch (e) { toast('Copie impossible : sélectionnez le texte à la main.', true); }
}

function vRepondre() {
  const P = S.rep || (S.rep = {});
  if (!S.D.repKit) return `<h2>Répondre à un prospect</h2><div class="carte"><div class="vide">Fonction disponible après la prochaine publication du logiciel (v2.65 ou plus).</div></div>`;
  return `<h2>Répondre à un prospect</h2>
  <form id="fRep" class="form" autocomplete="off">
   <label>E-mail de la demande (collez le texte, ou partagez-le depuis Gmail)</label>
   <textarea id="rTxt" rows="7" placeholder="Bonjour, nous serions 6 du 12 au 18 mars, est-ce disponible ? Y a-t-il des kayaks ?">${esc(P.texte || '')}</textarea>
   <div class="deux"><div><label>Prénom</label><input id="rPrenom" value="${esc(P.prenom || '')}"></div><div><label>E-mail du prospect</label><input type="email" id="rMail" value="${esc(P.email || '')}"></div></div>
   <label>Sujet de sa demande</label><input id="rSuj" value="${esc(P.titre || '')}">
   <button class="btn prim plein" id="rGo" style="margin-top:14px">Préparer la réponse</button>
   <p class="aide">Prix et disponibilités du site d'après les données du ${esc(new Date(S.D.genere).toLocaleDateString('fr-FR'))} : fonctionne même quand le PC est éteint.</p>
  </form>
  <div id="rRes"></div>`;
}
APRES.repondre = () => {
  const go = e => {
    if (e) e.preventDefault();
    const txt = $('#rTxt').value.trim(); if (!txt) { $('#rRes').innerHTML = ''; return; }
    const r = composerReponse(txt, $('#rSuj').value, $('#rPrenom').value.trim()), to = $('#rMail').value.trim();
    $('#rRes').innerHTML = `<h2>Réponse préparée</h2><div class="carte"><div class="ligne"><div class="corps"><b>${esc(r.resume)}</b>${r.reste ? `<div class="sej urgent">${r.reste} question(s) à compléter avant l'envoi (entre crochets).</div>` : ''}</div></div>
     <div class="ligne"><div class="corps"><textarea id="rOut" rows="14" style="width:100%">${esc(r.texte)}</textarea></div></div>
     <div class="actions"><a href="#" id="rGmail">✉️ Ouvrir dans Gmail</a><a href="#" id="rCop">📋 Copier</a><a href="#" id="rMailto">📨 Autre messagerie</a></div></div>
     <p class="aide">Astuce : pour répondre dans le fil de sa demande, ouvrez son e-mail dans Gmail, touchez « Répondre » puis collez le texte copié.</p>`;
    const texte = () => $('#rOut').value;
    $('#rGmail').onclick = ev => { ev.preventDefault(); location.href = lienGmailNouveau(to, r.sujet, texte()); };
    $('#rMailto').onclick = ev => { ev.preventDefault(); location.href = mailtoSimple(to, r.sujet, texte()); };
    $('#rCop').onclick = ev => { ev.preventDefault(); copier(texte()); };
  };
  $('#fRep').onsubmit = go;
  // saisie gardée (retour depuis Gmail : l'appli se recharge)
  [['rTxt', 'texte'], ['rPrenom', 'prenom'], ['rMail', 'email'], ['rSuj', 'titre']].forEach(([id, k]) => { const el = $('#' + id); if (el) el.oninput = () => { S.rep[k] = el.value; }; });
  if ($('#rTxt') && $('#rTxt').value) go();
};
// partage depuis Gmail (Android, appli installée) : ?titre=&texte=&lien=
(() => {
  const u = new URLSearchParams(location.search);
  if (!u.has('texte') && !u.has('titre') && !u.has('lien')) return;
  let texte = [u.get('texte'), u.get('lien')].filter(Boolean).join('\n');
  const email = (texte.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [''])[0];
  S.rep = { titre: u.get('titre') || '', texte, email };
  history.replaceState(null, '', location.pathname + '#repondre');
})();

// ---------- démarrage ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
charger(false);
