// GestionMPLH mobile : consultation seule des réservations.
// Les données arrivent chiffrées (donnees.json, AES-256-GCM) et sont
// déchiffrées ici, dans le téléphone, avec le mot de passe choisi dans le
// logiciel (Paramètres › Appli mobile). Rien n'est modifiable depuis l'appli ;
// seul un « projet de réservation » peut être envoyé (par e-mail).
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
  const f = { accueil: vAccueil, resas: vResas, cal: vCal, resa: () => vResa(decodeURIComponent(h[1] || '')), projet: vProjet }[S.vue] || vAccueil;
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
    <div class="actions"><a href="#" data-prep="${i}">✉️ Répondre</a></div></div></div>`).join('')}
    <div class="ligne"><div class="corps sej">« Répondre » ouvre ta messagerie avec la réponse prête (dates, prix du site, questions). Envoie-la depuis la boîte de la maison : le logiciel ajoutera ensuite le prospect à la base tout seul.</div></div></div>` : ''}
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
    location.href = `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent(p.repSujet || '')}&body=${encodeURIComponent(p.repTexte || '')}`;
  });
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

// ---------- démarrage ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
charger(false);
