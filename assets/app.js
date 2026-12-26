'use strict';
const $ = i => document.getElementById(i), A = window.Android;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FORMATS = { note: 'Note', liste: 'Liste', texto: 'Texto', courriel: 'Courriel' };
const DEFAUTS = { langue: 'fr-CA', nettoyer: true, crans: { note: 0, texto: 0, courriel: 0, liste: 0 }, point: true, copie: true, sansBip: true, horsLigne: false, moteur: '', signature: '', lexique: '', format: 'note' };

let D = { v: 2, items: [], r: {} };
let illisible = false;
try { const s = A.lire(); if (s) { const d = JSON.parse(s); if (!Array.isArray(d.items)) throw 0; D = d; } }
catch (e) { illisible = true; A.mettreDeCote(); }       // jamais écrire par-dessus des notes qu'on a pas réussi à lire
D.r = Object.assign({}, DEFAUTS, D.r);
D.r.crans = Object.assign({}, DEFAUTS.crans, D.r.crans);
if (D.v < 2) { for (const k in D.r.crans) if (D.r.crans[k] === 3) D.r.crans[k] = 4; D.v = 2; }   // 0.3 : « Magané » s'est glissé avant « Charrue »
let it = null, envoi = 0, minuterie = 0;                 // it = ce qu'on est en train d'écrire
const garder = () => { clearTimeout(minuterie); minuterie = setTimeout(ecrire, 400); };
function ecrire() { clearTimeout(minuterie); minuterie = 0; if (!A.ecrire(JSON.stringify(D))) toast("J'ai pas réussi à enregistrer. Ton téléphone est-tu plein?"); }

// ---------- petits messages ----------
let tToast = 0;
function toast(t, bouton, fait) {
  clearTimeout(tToast); $('toast').hidden = false; $('toast').firstElementChild.textContent = t;
  const b = $('toast').lastElementChild; b.hidden = !bouton; b.textContent = bouton || '';
  b.onclick = () => { $('toast').hidden = true; fait(); };
  tToast = setTimeout(() => $('toast').hidden = true, bouton ? 5000 : 2600);
}
function dialogue(titre, html, choix) {
  $('dlg').innerHTML = `<div><h2>${titre}</h2>${html}</div>`; $('dlg').hidden = false;
  for (const [nom, fait, p] of choix) {
    const b = document.createElement('button'); b.textContent = nom; if (p) b.className = 'p';
    b.onclick = () => { $('dlg').hidden = true; if (fait) fait(); };
    $('dlg').firstChild.append(b);
  }
}

// ---------- accueil ----------
const quand = t => {
  const d = new Date(t), j = new Date(), h = d.toLocaleTimeString('fr-CA', { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === j.toDateString()) return h;
  j.setDate(j.getDate() - 1); if (d.toDateString() === j.toDateString()) return 'hier, ' + h;
  return d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
};
const etatTexto = x => !x.etat ? '' : x.etat === 'ok' ? 'envoyé' : x.etat.startsWith('rate:') ? 'pas parti' : 'en route';
function accueil() {
  const q = $('cherche').value.trim().toLowerCase();
  $('cherche').hidden = D.items.length < 6 && !q;
  const l = D.items.filter(x => !q || [x.t, x.nom, x.num, x.a, x.objet].join(' ').toLowerCase().includes(q)).sort((a, b) => b.maj - a.maj);
  $('items').innerHTML = l.map(x => {
    const lignes = x.t.trim().split('\n').filter(Boolean);
    const gros = x.f === 'courriel' && x.objet ? x.objet : x.f === 'liste' ? lignes.join(', ') : lignes[0] || '(vide)';
    const e = x.f === 'texto' ? etatTexto(x) : '';
    const qui = x.f === 'texto' ? x.nom || x.num : x.f === 'courriel' ? x.a : '';
    return `<button class="item ${x.f}" data-id="${esc(x.id)}"><b>${esc(gros)}</b><span><i>${FORMATS[x.f]}</i>${qui ? ' à ' + esc(qui) : ''}${e ? `, <span class="${e === 'pas parti' ? 'rate' : ''}">${e}</span>` : ''} · ${quand(x.maj)}</span></button>`;
  }).join('') || `<div class="vide">${q ? 'Rien trouvé.' : '<strong>Pèse su’l piton pis jase.</strong>Quand t’arrêtes, c’est propre, ponctué et déjà dans ton presse-papier.'}</div>`;
}
$('items').onclick = e => { const b = e.target.closest('.item'); if (b) ouvrir(D.items.find(x => x.id === b.dataset.id)); };
$('cherche').oninput = accueil;

function boutonsFormat(ou, courant, choisir) {
  $(ou).innerHTML = Object.entries(FORMATS).map(([k, n]) => `<button data-f="${k}" aria-pressed="${k === courant}">${n}</button>`).join('');
  $(ou).onclick = e => { const b = e.target.closest('[data-f]'); if (b) choisir(b.dataset.f); };
}
const fAccueil = () => boutonsFormat('f-acc', D.r.format, f => { D.r.format = f; garder(); fAccueil(); });

// ---------- éditeur ----------
const T = $('texte');
let pile = [], pos = null;
function voir(e) { for (const x of ['acc', 'edi', 'reg']) $(x).hidden = x !== e; if (e === 'acc') { accueil(); fAccueil(); } }
function neuf(f, parler) { ouvrir({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), f, t: '', maj: Date.now() }); if (parler) parle(); }
function ouvrir(x) { it = x; pile = []; pos = null; T.value = x.t; dire(''); voir('edi'); habiller(); T.scrollTop = 0; niveaux.fill(0); dessiner(); }
// it.s = le texte tel que dicté; it.t = le même, passé dans le bouton à crans. C'est ce qui permet de revenir en arrière.
const CRANS = ['Propre', 'Relax', 'Joual', 'Magané', 'Charrue'];
const cran = () => it.f === 'liste' ? 0 : D.r.crans[it.f];
const rendre = s => Texte.joual(s, cran());
const poser = s => changer(rendre(s), s);
function changer(t, s = t) {    // toute modification passe ici
  it.t = t; it.s = s; it.maj = Date.now(); if (T.value !== t) T.value = t;
  if (t.trim() && !D.items.includes(it)) D.items.push(it);
  if (it.etat && it.f === 'texto') { A.oublierTexto(it.id); it.id += 'b'; delete it.etat; }  // modifié après l'envoi : c'est un nouveau texto
  garder(); boutons();
}
function empiler() { pile.push([it.t, it.s]); if (pile.length > 60) pile.shift(); }
function champ(cle, etiq, attrs, plus = '') { return `<div class="champ"><label for="c-${cle}">${etiq}</label><input id="c-${cle}" data-c="${cle}" value="${esc(it[cle])}" ${attrs}>${plus}</div>`; }
function habiller() {
  boutonsFormat('f-edi', it.f, reformater);
  const rec = (cle, nom) => { const v = new Set(), l = [];
    for (const x of [...D.items].sort((a, b) => b.maj - a.maj)) if (x !== it && x[cle] && !v.has(x[cle])) { v.add(x[cle]); l.push(x); }
    return it[cle] || !l.length ? '' : `<div class="recents">${l.slice(0, 6).map(x => `<button data-${cle}="${esc(x[cle])}" data-nom="${esc(x[nom] || '')}">${esc(x[nom] || x[cle])}</button>`).join('')}</div>`; };
  $('champs').innerHTML = it.f === 'texto'
    ? champ('num', 'À', 'type="tel" placeholder="Numéro"', `<span id="qui" style="color:var(--or)">${esc(it.nom)}</span><button class="rond" id="contact" aria-label="Choisir un contact"><svg class="i" viewBox="0 0 24 24"><use href="#i-gens"/></svg></button>`) + rec('num', 'nom')
    : it.f === 'courriel' ? champ('a', 'À', 'type="email" multiple autocapitalize="none" placeholder="Adresse (facultatif)"') + champ('objet', 'Objet', 'placeholder="Dis « objet » puis le sujet"') + rec('a', 'x') : '';
  T.placeholder = { note: 'Pèse su’l piton pis parle.', liste: 'Du lait, des œufs, deux pains…', texto: 'Dicte ton texto.', courriel: 'Bonjour Julie, …' }[it.f];
  boutons(); bouton();
}
$('champs').oninput = e => { const c = e.target.dataset.c; if (!c) return; it[c] = e.target.value.trim(); if (c === 'num') { it.nom = ''; $('qui').textContent = ''; } garder(); boutons(); };
$('champs').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'contact') return A.contact();
  if (b.dataset.num) { it.num = b.dataset.num; it.nom = b.dataset.nom; } else it.a = b.dataset.a;
  garder(); habiller();
};
function reformater(f) {
  if (f === it.f) return;
  if (mode) A.couper();
  empiler(); it.f = f; D.r.format = f;
  let t = it.t;
  if (f === 'liste') t = Texte.liste(t); else if (f === 'courriel') { it.s = Texte.courriel(it.s == null ? t : it.s); }
  garder(); if (t !== it.t) changer(t);
  else if (it.s != null && f !== 'liste') poser(it.s);
  habiller();
}
const complet = () => it.t.trim() + (it.f === 'courriel' && D.r.signature.trim() && it.t.trim() ? '\n\n' + D.r.signature.trim() : '');
const titre = () => it.f === 'liste' ? 'Épicerie' : it.f === 'courriel' ? it.objet || '' : '';
function boutons() {
  const plein = !!it.t.trim(), P = $('principal');
  P.textContent = { note: 'Partager', liste: 'Keep', texto: 'Envoyer', courriel: 'Courriel' }[it.f];
  P.disabled = !plein || !!mode; $('o-copie').disabled = $('o-part').disabled = !plein; $('o-undo').disabled = !pile.length;
}
function tourner() {
  D.r.crans[it.f] = (cran() + 1) % CRANS.length; if (A.tic) A.tic();
  if (mode) { it.t = rendre(it.s == null ? it.t : it.s); T.value = it.t; garder(); }
  else if (it.t.trim()) { empiler(); poser(it.s == null ? it.t : it.s); pos = null; if (D.r.copie) copier(true); }
  else garder();
  bouton();
}
function bouton() {
  const c = cran(); $('cran').hidden = it.f === 'liste';
  $('cran').setAttribute('aria-label', `Québéciser : ${CRANS[c]}. Toucher pour le cran suivant.`);
  $('cran').firstElementChild.textContent = CRANS[c]; $('aiguille').style.transform = `rotate(${-120 + 60 * c}deg)`;
  [...$('crans').children].forEach((x, i) => x.setAttribute('fill', i <= c ? '#e9b44c' : '#2a364c'));
}
function dire(t, vif) { $('etat').textContent = t; $('etat').className = vif ? 'vif' : ''; }
function copier(auto) { if (!it.t.trim()) return; A.copier(complet()); dire(auto ? 'Copié, prêt à coller.' : 'Copié.'); }

T.oninput = () => { if (!pile.length || Date.now() - (T.frappe || 0) > 1500) empiler(); T.frappe = Date.now(); changer(T.value); dire(''); };
const noterPos = () => { if (document.activeElement === T) pos = T.selectionStart; };
T.onkeyup = T.onclick = T.onselect = noterPos;
T.onpointerdown = () => { if (mode) A.couper(); };       // toucher au texte = on arrête d'écouter et on corrige
$('o-undo').onclick = () => { if (mode) A.couper(); if (pile.length) { changer(...pile.pop()); pos = null; dire('Annulé.'); } };
$('o-copie').onclick = () => copier();
$('o-part').onclick = () => A.partager(titre(), complet(), '');
$('o-poub').onclick = () => {
  if (mode) A.couper();
  const x = it, y = D.items.includes(x); D.items = D.items.filter(z => z !== x); it = null; ecrire(); voir('acc');
  if (y) toast('Jeté.', 'Annuler', () => { D.items.push(x); ecrire(); accueil(); });
};
$('b-neuf').onclick = () => { if (mode) A.couper(); neuf(it.f, true); };
$('principal').onclick = () => {
  if (it.f === 'note') return A.partager('', complet(), '');
  if (it.f === 'liste') return A.partager(titre(), complet(), 'com.google.android.keep');
  if (it.f === 'courriel') return A.courriel(it.a || '', it.objet || '', complet());
  if ((it.num || '').replace(/\D/g, '').length < 3) { $('c-num').focus(); return dire('À qui on envoie ça?', true); }
  if (it.etat && !it.etat.startsWith('rate')) return dire('Déjà envoyé.');
  const x = it; clearTimeout(envoi); toast(`Part à ${x.nom || x.num} dans 3 s`, 'Annuler', annulerEnvoi);
  $('principal').disabled = true;
  envoi = setTimeout(() => {
    envoi = 0; $('toast').hidden = true; if (x.etat) A.oublierTexto(x.id); x.etat = 'reste:1'; ecrire();
    A.texto(JSON.stringify({ id: x.id, numero: x.num, texte: x.t.trim() }));
  }, 3000);
};

function annulerEnvoi() { clearTimeout(envoi); envoi = 0; if (it) { boutons(); dire('Pas envoyé.'); } }

// ---------- dictée ----------
let mode = '', avant = '', apres = '', entendu = false;          // mode : '', 'part', 'ecoute', 'fin'
const opts = () => ({ nettoyer: D.r.nettoyer, lexique: lexique() });
const lexique = () => D.r.lexique.split('\n').map(l => l.split('=')).filter(p => p.length > 1 && p[0].trim()).map(p => ({ de: p[0].trim(), a: p.slice(1).join('=').trim() }));
function parle() {
  if (mode) { mode = 'fin'; dire('Je finis d’écrire…'); microVisuel(); return A.arreter(); }
  if (envoi) { $('toast').hidden = true; annulerEnvoi(); }
  if (it.s == null || (pos != null && pos < it.t.length)) it.s = it.t;     // on insère au milieu : ce qui est à l'écran devient l'original
  const t = it.s, p = pos == null || it.f === 'liste' || pos >= it.t.length ? t.length : pos;
  avant = t.slice(0, p); apres = t.slice(p); entendu = false;
  mode = 'part'; T.readOnly = true; T.blur(); dire('J’ouvre le micro…'); microVisuel(); boutons();
  A.dicter(JSON.stringify({ langue: D.r.langue, horsLigne: D.r.horsLigne, moteur: D.r.moteur, sansBip: D.r.sansBip, mots: lexique().map(x => x.a).filter(Boolean) }));
}
function microVisuel() {
  $('m-edi').classList.toggle('on', !!mode); $('m-edi').setAttribute('aria-label', mode ? 'Arrêter' : 'Dicter');
  $('m-edi').querySelector('use').setAttribute('href', mode ? '#i-stop' : '#i-micro');
}
function assembler(brut) {
  if (it.f === 'liste') { const l = Texte.liste(Texte.traiter(brut, opts()), avant); return l ? avant.replace(/\s+$/, '') + (avant.trim() ? '\n' : '') + l : avant; }
  return Texte.ajouter(avant, brut, opts());
}
const joint = a => a + (apres && !/\s$/.test(a) && /^[\p{L}\p{N}]/u.test(apres) ? ' ' : '') + apres;
const suivre = () => { if (!apres) T.scrollTop = T.scrollHeight; };

const RECU = {
  ecoute() { if (mode === 'part') { mode = 'ecoute'; dire('Vas-y, j’écoute.', true); microVisuel(); } },
  niveau(v) { if (mode) { niveaux.push(+v); niveaux.shift(); dessiner(); } },
  partiel(t) { if (!it || !mode || Texte.commande(t)) return; T.value = rendre(joint(assembler(t))); suivre(); },
  phrase(t) {
    if (!it || !mode) return;
    const c = Texte.commande(t);
    if (c === 'efface') { if (pile.length) changer(...pile.pop()); avant = it.s.slice(0, it.s.length - apres.length); T.value = it.t; return dire('Effacé.', true); }
    if (c === 'arrete') { T.value = it.t; mode = 'fin'; return A.couper(); }
    const o = it.f === 'courriel' && t.match(/^\s*(?:l['’])?objet(?: du courriel)?(?: c['’]est| est| :|:)?\s+(.+)/i);
    if (o) { it.objet = Texte.coller('', Texte.traiter(o[1], opts())).replace(/\.$/, ''); $('c-objet').value = it.objet; T.value = it.t; entendu = entendu || !!it.t; return garder(); }
    empiler(); avant = assembler(t); entendu = true; poser(joint(avant)); suivre();
  },
  fini(souci) {
    if (!mode) return;
    mode = ''; T.readOnly = false; microVisuel(); niveaux.fill(0); dessiner();
    if (!it) return;
    if (T.value !== it.t) T.value = it.t;
    if (entendu) {
      let t = it.s;
      if (!apres && D.r.point && (it.f === 'note' || it.f === 'courriel')) t = Texte.finir(t);
      if (!apres && it.f === 'texto' && D.r.point && Texte.finir(t).endsWith('?')) t = Texte.finir(t);
      if (it.f === 'courriel') t = Texte.courriel(t);
      if (t !== it.s) poser(t);
      if (D.r.copie) copier(true); else dire('');
      ecrire();
    } else dire(souci ? '' : it.t ? '' : 'J’ai rien entendu.');
    if (souci) dire((entendu && D.r.copie ? 'Copié. ' : '') + souci, true);
    pos = null; boutons();
  },
  contact(j) { const c = JSON.parse(j); if (!it) return; it.nom = c.nom; it.num = c.numero; garder(); habiller(); },
  textos(j) {
    const e = JSON.parse(j); let n = 0;
    for (const x of D.items) if (e[x.id] && e[x.id] !== x.etat) { x.etat = e[x.id]; n++;
      if (x === it) dire(x.etat === 'ok' ? 'Texto envoyé.' : x.etat.startsWith('rate') ? `Le texto est pas parti (${x.etat.slice(5)}).` : 'En route…', x.etat !== 'ok'); }
    if (n) { garder(); if (it) boutons(); if (!$('acc').hidden) accueil(); }
  },
  refus(q) {
    if (q === 'micro') return dialogue('Le micro est bloqué', '<p>Sans micro, pas de dictée. Active la permission « Micro » dans les réglages de l’app.</p>', [['Ouvrir les réglages', () => A.reglagesApp(), 1], ['Plus tard']]);
    const x = D.items.find(z => z.id === q.slice(4)); if (x) { delete x.etat; garder(); } if (it) boutons();
    dialogue('Android bloque les textos', '<p>C’est normal pour une app installée hors du Play Store. Dans les réglages de Jase : menu ⋮ en haut, « Autoriser les paramètres restreints », puis Autorisations, SMS.</p><p>Sinon, je peux ouvrir ton app Messages avec le texte déjà dedans.</p>',
      [['Ouvrir les réglages', () => A.reglagesApp(), 1], ...(x ? [['Passer par Messages', () => A.parMessages(x.num, x.t.trim())]] : []), ['Fermer']]);
  },
  message(t) { toast(t); },
  action(f) { if (!FORMATS[f]) return; if (mode) A.couper(); $('dlg').hidden = true; D.r.format = f; neuf(f, true); },
  pause() { if (envoi) { annulerEnvoi(); $('toast').hidden = true; toast('Texto pas envoyé : t’as quitté l’app avant la fin.'); } ecrire(); },
  restaurer(j) {
    try {
      const d = JSON.parse(j); if (!Array.isArray(d.items)) throw 0;
      const ids = new Set(D.items.map(x => x.id)); let n = 0;
      for (const x of d.items) if (x && typeof x.id === 'string' && typeof x.t === 'string' && FORMATS[x.f] && !ids.has(x.id)) { x.maj = +x.maj || Date.now(); ids.add(x.id); D.items.push(x); n++; }
      if (d.r && typeof d.r === 'object') for (const k in DEFAUTS) if (k !== 'crans' && typeof d.r[k] === typeof DEFAUTS[k]) D.r[k] = d.r[k];
      ecrire(); reglages(); toast(n ? `${n} élément${n > 1 ? 's' : ''} récupéré${n > 1 ? 's' : ''}.` : 'Rien de nouveau dans cette sauvegarde.');
    } catch (e) { toast('Ce fichier-là est pas une sauvegarde de Jase.'); }
  }
};

// ---------- la ceinture fléchée qui bouge avec la voix ----------
const niveaux = new Array(15).fill(0), COUL = ['#c9302c', '#f1e7d0', '#4fae86', '#e9b44c', '#5b8fd6'];
function dessiner() {
  const c = $('fleche'), l = innerWidth, h = c.clientHeight, dp = Math.min(devicePixelRatio || 1, 2); if (!h) return;
  if (c.width !== Math.round(l * dp) || c.height !== Math.round(h * dp)) { c.width = Math.round(l * dp); c.height = Math.round(h * dp); }
  const g = c.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, l, h);
  const n = 14, pas = l / n, ep = h / 9; g.lineWidth = ep * .95; g.lineJoin = 'miter';
  COUL.forEach((k, r) => {
    g.strokeStyle = k; g.beginPath();
    for (let i = -1; i <= n * 2 + 1; i++) {
      const v = niveaux[Math.max(0, Math.min(14, Math.abs(Math.round(i / 2) - 7) > 7 ? 0 : 14 - 2 * Math.abs(Math.round(i / 2) - 7)))];
      const y = h / 2 + (r - 2) * ep * 1.25 + (i % 2 ? -1 : 1) * h * (.035 + v * .17);
      i < 0 ? g.moveTo(i * pas / 2, y) : g.lineTo(i * pas / 2, y);
    }
    g.stroke();
  });
}
addEventListener('resize', dessiner);

// ---------- réglages ----------
const CASES = [
  ['copie', 'Copier tout seul', 'Dès que t’arrêtes de parler, c’est dans le presse-papier.'],
  ['nettoyer', 'Nettoyer', 'Enlève les « euh », les « là » qui traînent, les « tsé », les faux départs, et comprend « je veux dire » quand tu te reprends.'],
  ['point', 'Ponctuer la fin', 'Met le point ou le point d’interrogation quand t’as fini.'],
  ['sansBip', 'Couper les bips', 'Garde le premier bip et coupe les autres. Ta musique est muette pendant la dictée.'],
  ['horsLigne', 'Hors ligne si possible', 'La reconnaissance se fait sur le téléphone quand la langue est téléchargée. Moins précis.']
];
function reglages() {
  let s = []; try { s = JSON.parse(A.services()); } catch (e) { }
  const sel = (k, l) => `<select data-r="${k}" id="r-${k}">${l.map(([v, n]) => `<option value="${esc(v)}" ${D.r[k] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  $('reg-c').innerHTML = CASES.map(([k, n, d]) => `<label class="r"><span>${n}<small>${d}</small></span><input type="checkbox" data-r="${k}" ${D.r[k] ? 'checked' : ''}></label>`).join('') +
    `<label class="r"><span>Langue</span>${sel('langue', [['fr-CA', 'Français (Québec)'], ['en-CA', 'Anglais (Canada)'], ['fr-FR', 'Français (France)']])}</label>
    <label class="r"><span>Service vocal</span>${sel('moteur', [['', 'Google (auto)'], ...s.map(x => [x.id, x.nom])])}</label>
    <h2>Le bouton à crans</h2><p>Propre : je ne suis pas là.<br>Relax : je suis pas là.<br>Joual : chu pas là.<br>Magané : j’pas là.<br>Charrue : ch’pas là.<br>Chaque format garde son cran : tes textos peuvent être en Charrue pis tes courriels rester Propres.</p>
    <h2>Mes mots</h2><p>Quand Google comprend de travers. Une correction par ligne : ce qu’il entend = ce que tu veux.</p>
    <textarea data-r="lexique" placeholder="shred corps = Shredcore" autocapitalize="none" spellcheck="false">${esc(D.r.lexique)}</textarea>
    <h2>Signature des courriels</h2><textarea data-r="signature" placeholder="Ton nom, ton titre">${esc(D.r.signature)}</textarea>
    <h2>Ce que tu peux dire</h2><p>« virgule », « point », « point d’interrogation », « à la ligne », « nouveau paragraphe », « nouveau tiret », « ouvre la parenthèse », « ouvre les guillemets ».<br>Tout seul, après une pause : « efface ça », « arrête la dictée ».<br>Tu te trompes? « mardi, je veux dire mercredi ».</p>
    <h2>Mes affaires</h2><button class="gros" id="x-md">Exporter en Markdown</button><button class="gros" id="x-sauve">Faire une sauvegarde</button><button class="gros" id="x-rest">Récupérer une sauvegarde</button>
    <h2>Vie privée</h2><p>Jase a pas accès à Internet et garde tout sur ton téléphone. C’est le service vocal de Google qui entend ta voix; en ligne, elle passe par ses serveurs.</p>
    <p style="margin-top:20px">Jase 0.3.1, Atelier DIY Dez. Logiciel libre, GPL-3.0.</p>`;
  const jour = new Date().toLocaleDateString('fr-CA');
  $('x-md').onclick = () => A.enregistrer(`jase-${jour}.md`, 'text/markdown', markdown());
  $('x-sauve').onclick = () => A.enregistrer(`jase-sauvegarde-${jour}.json`, 'application/json', JSON.stringify(D));
  $('x-rest').onclick = () => A.ouvrirSauvegarde();
}
const markdown = () => '# Jase\n' + [...D.items].sort((a, b) => b.maj - a.maj).map(x =>
  `\n## ${FORMATS[x.f]}, ${new Date(x.maj).toLocaleString('fr-CA', { dateStyle: 'medium', timeStyle: 'short' })}\n\n` +
  (x.num ? `À : ${x.nom || ''} ${x.num}\n\n` : x.a ? `À : ${x.a}\n\n` : '') + (x.objet ? `Objet : ${x.objet}\n\n` : '') +
  (x.f === 'liste' ? x.t.trim().split('\n').map(l => '- [ ] ' + l).join('\n') : x.t.trim()) + '\n').join('');
$('reg-c').oninput = e => { const k = e.target.dataset.r; if (k) { D.r[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; garder(); } };

$('b-reg').onclick = () => { reglages(); voir('reg'); $('reg-c').scrollTop = 0; };
$('b-ret').onclick = $('b-ret2').onclick = () => Jase.retour();
$('m-acc').onclick = () => neuf(D.r.format, true);
$('m-edi').onclick = parle;
$('cran').onclick = tourner;

window.Jase = {
  recevoir(q, v) { if (RECU[q]) RECU[q](v); },
  retour() {
    if (!$('dlg').hidden) { $('dlg').hidden = true; return true; }
    if (!$('acc').hidden) return false;
    if (mode) A.couper();
    if (envoi) { $('toast').hidden = true; annulerEnvoi(); }
    if (it && !it.t.trim()) D.items = D.items.filter(x => x !== it);
    it = null; ecrire(); voir('acc'); return true;
  }
};
voir('acc'); A.pret();
if (illisible) dialogue('J’ai pas réussi à lire tes notes', '<p>Elles sont pas effacées : le fichier est mis de côté sur ton téléphone, pis Jase repart à neuf. Si t’as une sauvegarde, récupère-la dans les réglages.</p>', [['Correct', null, 1]]);
