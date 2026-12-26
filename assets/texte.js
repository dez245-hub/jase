/* Jase : du son au texte québécois. Aucune dépendance; testé avec node tests/texte.test.js */
(function (monde) {
  'use strict';
  const L = '\\p{L}\\p{N}';
  // Un mot ou une suite de mots au complet, accents compris (\b ne connaît pas les accents).
  const mot = (s, f = 'giu') => new RegExp(`(?<![${L}'-])(?:${s})(?![${L}-])`, f);

  const COMMANDES = [
    [mot("points? de suspension"), ' … '],
    [mot("points? d'interrogation"), ' ? '],
    [mot("points? d'exclamation"), ' ! '],
    [mot('point[ -]virgule'), ' ; '],
    [mot('point,? (?:à la ligne|nouvelle ligne)'), ' .\n'],
    [mot('point final'), ' . '],
    [mot('(?<!(?:la|une|cette|de|chaque) )virgule'), ' , '],
    [mot('nouveau paragraphe'), '\n\n'],
    [mot('nouveau tiret'), '\n- '],
    [mot('(?<!p[êe]che[rs]? )à la ligne|nouvelle ligne|change de ligne'), '\n'],
    [mot('ouvr(?:e|ez|ir) (?:la |les |une )?parenthèses?'), ' ( '],
    [mot('ferm(?:e|ez|er) (?:la |les )?parenthèses?'), ' ) '],
    [mot('ouvr(?:e|ez|ir) (?:les |des )?guillemets?'), ' « '],
    [mot('ferm(?:e|ez|er) (?:les |des )?guillemets?'), ' » '],
    // « point » tout seul est ambigu : seulement en fin de phrase, pas après « un », « le », « au »…
    [/(?<![\p{L}\p{N}'-])(?<!(?:^|[\s'])(?:l[ea]|un|ce|du|de|des|au|à|sur|ton|mon|son|bon|mauvais|quel|chaque|aucun|premier|dernier|gros|tel|autre|même|cher|en|ne|faible|fort|rond) )point\s*$/iu, ' . '],
    [/^\s*deux[ -]points\s*$/iu, ' : ']
  ];

  const NEG = "pas|plus|jamais|rien|personne|même";
  const av = "(?<![\\p{L}\\p{N}'-])", ap = "(?![\\p{L}\\p{N}-])", V = '[aeéèêiouhœ]';
  const brut = r => new RegExp(r, 'giu');
  // Chaque règle a son cran : 1 Relax, 2 Joual, 3 Magané, 4 Charrue. Un cran comprend ceux d'avant.
  const JOUAL = [
    [4, mot("qu'est[- ]ce que c'est(?: que)? ça"), 'quessé ça'],
    [4, brut(`${av}qu'est[- ]ce qu(?:e |'(?=[\\p{L}]))`), 'quessé '],
    [4, mot("qu'est[- ]ce qui"), 'quessé qui'],
    [4, brut(`${av}c'est (?=une?${ap})`), "c't'"],
    [1, mot(`(?:ne |n')((?:(?:y|en|me|te|se|le|la|les|lui|nous|vous|leur) |[mtsl]')*[\\p{L}']+) (${NEG})`), '$1 $2'],
    [1, brut(`${av}je (?=[aeéèêiouh]|y )(?!ha[iï]|hu[ir])`), "j'"],
    [1, brut(`${av}tu (?=(?:es|as|avais|étais|auras|aurais|en|y|aimes|arrives)${ap}(?!'))`), "t'"],
    [1, brut(`${av}il y (?=a(?:vait|ura|urait)?${ap})`), "y'"],
    [1, mot('il faut'), 'faut'], [1, mot('il faudrait'), 'faudrait'],
    [1, mot('cela'), 'ça'],
    [3, mot("(?:je |j')suis pas|chu pas"), "j'pas"],
    [4, mot("j'pas"), "ch'pas"],
    [2, mot('je suis'), 'chu'],
    [2, mot('je vais'), "j'vas"],
    [4, mot("(?:je |j')sais pas"), 'chais pas'],
    [2, brut(`${av}je (?=(?:me|te|le|la|les|sais|veux|peux|pense|fais|dis|viens|prends|vois|voulais|pensais|pouvais|savais|mange|dois|parle|trouve)${ap})`), "j'"],
    [4, brut(`${av}j(?:e |')(?=[pctfq])`), "ch'"],
    [3, brut(`${av}je (?=[bcdfglmnpqrstv])`), "j'"],
    [2, mot('et puis|puis(?!-)'), 'pis'],
    [2, mot('cette'), "c'te"],
    [2, mot('petit(e?s?)'), "p'tit$1"],
    [4, mot('maintenant'), 'astheure'],
    [4, mot('ici'), 'icitte'],
    [4, mot('peut-être'), "p't'être"],
    [4, mot('moi'), 'moé'], [4, mot('toi'), 'toé'],
    [3, mot('sur le'), "su'l"], [3, mot('dans les'), 'dins'],
    [4, mot('tout de suite'), "tu'suite"],
    [4, mot('quelque chose'), 'kekchose'],
    [4, mot('(fait|fais|faire|faisait) froid'), '$1 frette'],
    [3, brut(`${av}ils? (?=${V})`), "y'"],
    [3, brut(`${av}ils? (?=\\p{L})`), 'y ']
  ];
  /** Le bouton à crans : 0 Propre (on touche à rien) … 4 Charrue. */
  function joual(s, cran) {
    s = String(s).replace(/[’ʼ]/g, "'");
    for (const [c, r, v] of JOUAL) if (cran >= c)
      s = s.replace(r, (m, ...g) => {
        const t = v.replace(/\$(\d)/g, (_, n) => g[n - 1] || '');
        return /^\p{Lu}/u.test(m) ? majuscule(t) : t;
      });
    return s;
  }

  // « je je », « le le »… mais pas « nous nous » ni « vous vous », qui se disent.
  const BEGAIE = mot('(je|tu|il|on|ça|le|la|les|de|des|du|un|une|et|pis|mais|que|dans|pour|à|avec|sur)(?: \\1)+');

  const TRAINE = /,? ?(?<![\p{L}'-])(?:tsé|t'sais|tsais)(?![\p{L}'-])(?: là(?![\p{L}-]))?,?/giu;

  // Le « là » de remplissage. On garde celui qui veut dire un endroit ou un moment : « chu là », « mets ça là », « d'ici là », « là où ».
  const LA = new RegExp(`(?:,? (?<!(?<![${L}'])(?:(?:\\p{L}+')?(?:es|est|était|étais|étaient|ici|a|as)|ça|suis|chu|sont|sommes|êtes|sera|serai|seras|seront|serait|être|été|` +
    `pas|plus|par|de|jusque|que|reste[rsz]?|resté|va|vas|allé|aller|vais|met|mets|mis|mettre|mettez|encore|toujours|déjà|tout|toute|tous|toutes|juste|viens|vient|venir|laisse|laissé|passe|passé|arrête|assis|loin|quand|où) )là)+(?![${L}'-])` +
    `(?! (?:où|dedans|dessus|dessous|bas|haut)(?![${L}])),?|,\\s*là(?=\\s*[,.!?…])`, 'giu');

  // Mots que Google met en majuscule au début de chaque bout, même en milieu de phrase.
  const PETITS = new Set(("je j' tu t' il elle on nous vous ils elles le la les l' un une des du de d' au aux ce c' cet cette ces ça " +
    "mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs et ou mais donc car ni si que qu' qui quand comme pour par avec sans " +
    "sur sous dans en à y puis pis chu ben bien alors après avant pas plus parce faut est c'est j'ai t'as y'a").split(' '));

  const majuscule = s => s.replace(/^([\s(«\u00a0-]*)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase());

  // Typographie d'ici : rien avant ? ! ; mais une espace insécable avant : et dans les « ».
  function ponctuer(s) {
    return s
      .replace(/[ \u00a0\u202f]+([,.…;?!)])/g, '$1')
      .replace(/([,;?!…])(?=\p{L})/gu, '$1 ')
      .replace(/\( +/g, '(')
      .replace(/«\s*/g, '«\u00a0').replace(/\s*»/g, '\u00a0»')
      .replace(/[ \u00a0]+:(?=\s|$)/g, '\u00a0:')
      .replace(/,(?=[.?!…])/g, '')
      .replace(/([.?!…])\.(?!\.)/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ *\n */g, '\n').replace(/\n-(?=\S|$)/g, '\n- ')
      .replace(/([.?!]\s+|\n(?:- )?)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
  }

  const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Un bout reconnu → texte propre. o = {joual, lexique:[{de, a}]} */
  function traiter(brut, o = {}) {
    let s = ' ' + String(brut).replace(/[’ʼ]/g, "'").trim();
    if (o.nettoyer) s = s.replace(mot('e+u+h+m*|e+u+m+|h+e+u+h*m*|h+u+m+|m{3,}'), '').replace(/ {2,}/g, ' ').replace(/^ , ?/, ' ')
      .replace(BEGAIE, '$1').replace(TRAINE, '').replace(/(?:,? là(?![\p{L}'-])){2,}/giu, '').replace(LA, m => m.includes(',') ? ',' : '').replace(/^ (?:là[ .,!…]*)+$/i, '').replace(/^ là,? (?=\p{L})(?!où|dedans|dessus|dessous|bas|haut)/iu, ' ').replace(/([.…])\s*Là[.…]*$/, '$1');
    for (const [r, v] of COMMANDES) s = s.replace(r, v);
    for (const { de, a } of o.lexique || [])
      if (de && de.trim()) s = s.replace(mot(echapper(de.trim().replace(/[’ʼ]/g, "'"))), () => a || '');
    return ponctuer(s).replace(/^ +| +$/g, '');
  }

  /** Colle un bout traité à la suite de ce qui est déjà écrit. */
  function coller(avant, bout) {
    if (!bout) return avant;
    if (/^[,.…;?!)\n\u00a0]/.test(bout)) {
      avant = avant.replace(/[ \u00a0]+$/, '');
      if (/^[.?!…]/.test(bout)) avant = avant.replace(/,$/, '');
      if (/^[.]/.test(bout) && /[.?!…]$/.test(avant)) bout = bout.slice(1);
      return avant + bout;
    }
    const debut = !avant.trim() || /[.?!][»\u00a0]*\s*$/.test(avant) || /\n(?:- )?$/.test(avant);
    if (debut) bout = majuscule(bout);
    else {
      const m = bout.match(/^[\p{L}]+(?:'[\p{L}]*)?/u);
      if (m && (PETITS.has(m[0].toLowerCase()) || PETITS.has(m[0].toLowerCase().replace(/'.*/, "'"))))
        bout = bout[0].toLowerCase() + bout.slice(1);
    }
    return avant + (avant === '' || /[\s(\u00a0]$/.test(avant) ? '' : ' ') + bout;
  }

  // ----- Se reprendre en parlant -----
  const nu = m => m.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
  const jetons = s => [...s.matchAll(/\S+/g)].map(m => ({ m: nu(m[0]), i: m.index, f: m.index + m[0].length })).filter(x => x.m);

  /** « pas de ramener le… Oublie pas de ramener le câble » : enlève le faux départ. */
  function fauxDepart(avant, bout) {
    const a = jetons(avant.slice(avant.lastIndexOf('\n') + 1)), b = jetons(bout).slice(0, 14), base = avant.lastIndexOf('\n') + 1;
    for (let k = 0; k <= 2; k++)
      for (let n = Math.min(10, a.length, b.length - k); n >= (k ? 3 : 2); n--) {
        let ok = true;
        for (let x = 0; x < n && ok; x++) ok = a[a.length - n + x].m === b[k + x].m;
        if (ok) return avant.slice(0, base + a[a.length - n].i);
      }
    return avant;
  }
  function parenthesesDuParler(s) {                    // même chose à l'intérieur d'un seul bout
    let r = '';
    for (const p of s.split(/(?<=\.\.\.|…)\s+/)) {
      const g = /(?:\.\.\.|…)\s*$/.test(r) ? fauxDepart(r, p) : r;
      r = g + (g && !/\s$/.test(g) ? ' ' : '') + p;
    }
    return r;
  }

  const distance = (a, b) => {
    let l = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, l[j] + 1, l[j - 1] + (a[i - 1] !== b[j - 1])); l = n; }
    return l[b.length];
  };
  /** Remplace dans avant ce que la personne vient de corriger. null = pas trouvé. */
  function remplacer(avant, bon) {
    const b = jetons(bon), a = jetons(avant); if (!b.length || !a.length || b.length > 4) return null;
    const cible = b[b.length - 1].m; let mieux = null, note = .55;
    for (const x of a.slice(-12)) {                    // le mot qui sonne le plus pareil
      if (x.m === cible || x.m.length < 3) continue;
      let c = 0; while (c < Math.min(x.m.length, cible.length) && x.m[c] === cible[c]) c++;
      const s = Math.max(1 - distance(x.m, cible) / Math.max(x.m.length, cible.length), c >= 3 ? .56 + c / 100 : 0);
      if (s >= note) { note = s; mieux = x; }
    }
    if (!mieux) return null;
    const vieux = avant.slice(mieux.i, mieux.f), mots = bon.trim().split(/\s+/), neuf = mots[mots.length - 1].replace(/[.,!?…]+$/, '');
    const maj = /^\p{Lu}/u.test(vieux) ? majuscule(neuf) : neuf[0].toLowerCase() + neuf.slice(1);
    return avant.slice(0, mieux.i) + maj + (vieux.match(/[.,!?…;:)]+$/) || [''])[0] + avant.slice(mieux.f);
  }
  const JVD = "(?<!ce que |que |qu'est-ce que )je v(?:eux|oulais) dire";
  /** Colle un bout en tenant compte des reprises : « mardi, je veux dire mercredi », « garage, je veux dire ». */
  function ajouter(avant, brut, o = {}) {
    let s = String(brut).replace(/[’ʼ]/g, "'").trim();
    if (o.nettoyer) {
      const fin = s.match(new RegExp(`^(?:non,? |euh,? )?(.+?)[.,…]* ${JVD}[.!]?$`, 'iu'));
      if (fin) {                                       // dit après coup, tout seul
        const mots = fin[1].split(/[.,…]+\s+/).pop();   // « Garage. Garage, je veux dire »
        const r = remplacer(avant, traiter(mots, o)); if (r != null) return r;
      }
      const mil = s.match(new RegExp(`^(.*?)[.,…]*\\s*(?<![${L}'-])${JVD},? (\\S+(?: \\S+){0,2})$`, 'iu'));
      if (mil) {
        const deja = coller(avant, traiter(mil[1], o)), bon = traiter(mil[2], o), n = jetons(bon).length, j = jetons(deja);
        if (!mil[1].trim() || j.length <= n) {
          const r = remplacer(avant, bon); if (r != null) return r;
          const d = jetons(avant); if (n && d.length > n && !/[.?!\n]$/.test(avant)) return coller(avant.slice(0, d[d.length - n].i).replace(/\s+$/, ''), bon);
        }
        else return coller(deja.slice(0, j[j.length - n].i).replace(/\s+$/, ''), bon);
      }
      s = parenthesesDuParler(s);
    }
    const bout = traiter(s, o);
    return coller(o.nettoyer && bout ? fauxDepart(avant, bout) : avant, bout);
  }

  /** Une commande dite toute seule, pas du texte. */
  function commande(brut) {
    const s = String(brut).toLowerCase().replace(/[’ʼ]/g, "'").replace(/[.,!?]/g, '').trim();
    if (/^(efface|effacer|enlève|oublie) (ça|ca|sa)$/.test(s)) return 'efface';
    if (/^(arrête|arrêter|arrêtez|ferme|stop|fin de) (la |le )?(dictée|micro)$/.test(s)) return 'arrete';
    return null;
  }

  /** Ponctuation de la fin quand la personne a fini de parler. */
  function finir(s) {
    const t = s.replace(/\s+$/, '');
    if (!t || !/[\p{L}\p{N})]$/u.test(t) || /(?:^|\n)- [^\n]*$/.test(t)) return s;
    const derniere = t.split(/[.?!…]\s+|\n/).pop().toLowerCase();
    const question = /^(?:(?:pis|et|mais|allô|salut|bonjour|hey|eille),? )?(?:est[- ]ce que|est[- ]ce qu'|qu'est[- ]ce|quessé|pourquoi|comment ça|combien|où est|où sont|où t'es|où es|quand est-ce|qui est-ce|c'est quoi|c'est qui|c'est où|c'est quand)/.test(derniere)
      || /^(?:(?:pis|et|mais) )?\S+(?: \S+)?[ -]tu(?: |$)/.test(derniere) && /^(?:(?:pis|et|mais) )?(?:t'es|t'as|tu \S+|ça \S+|c'est|y'a|a|faut|on \S+|as|es|veux|peux|vas|viens|sais|penses)[ -]tu/.test(derniere);
    return t + (question ? '?' : '.');
  }

  const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20 };
  const NB = Object.keys(NOMBRES).join('|');

  /** « du lait des œufs deux pains et du beurre de pinottes » → un article par ligne, prêt pour Keep. */
  function liste(brut, deja = '') {
    const vus = new Set(deja.split('\n').map(x => x.trim().toLowerCase()));
    return String(brut).replace(/[’ʼ]/g, "'")
      .replace(/(\d),(\d)/g, '$1\u0001$2')
      .replace(mot("(?:faudrait|il faut|faut|on a besoin|j'ai besoin|achète[rz]?|acheter|ajoute[rz]?|mets|rajoute[rz]?|ça prend|ça nous prend)(?: aussi)?(?: que)?"), '\n')
      .replace(/[,;.!?…\n]+(?= |$|\n|\p{L})/gu, '\n')
      .replace(/(?<![\p{L}\p{N}'-])(?:et puis|et|pis|puis)(?: aussi| après)? (?=\S)/giu, '\n')
      // un article ou un nombre commence un nouvel item, sauf après « de », « à », « avec »…
      .replace(new RegExp(`(?<=[${L}])(?<!(?<![${L}])(?:de|d'|à|au|aux|avec|pour|par|en|sans|sur|ou|du|la|le|les|des|x|environ|moins)) (?=(?:du|de la|de l'|des|${NB}|\\d+)(?:(?<=') ?| )[${L}])`, 'giu'), '\n')
      .split('\n')
      .map(x => x.replace(/\u0001/g, ',').replace(/^[\s-]+|\s+$/g, '')
        .replace(/^(?:(?:de )?l'\s*|(?:du|de la|des|de|le|la|les|une?(?= (?!peu|coup)))\s+|d'\s*)/i, '')
        .replace(new RegExp(`^(${NB}) `, 'i'), (_, a) => NOMBRES[a.toLowerCase()] + ' '))
      .filter(x => x && !vus.has(x.toLowerCase()) && vus.add(x.toLowerCase()))
      .map(majuscule).join('\n');
  }

  /** Salutation et formule de fin chacune sur leur ligne. Le repasser deux fois ne change rien. */
  function courriel(s) {
    s = s.trim().replace(/^((?:Bonjour|Bonsoir|Salut|Allô|Cher|Chère|Madame|Monsieur)(?: (?:à (?:tous|toutes|toi|vous)(?: et à toutes)?|tout le monde|la gang|l'équipe|madame|monsieur|\p{Lu}[\p{L}'-]*))*),?(?:[ ]+|\n+|$)/u,
      (_, a) => a + ',\n\n').replace(/(,\n\n)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase());
    return s.replace(/([.?!…])[ \n]+((?:Merci(?: (?:beaucoup|d'avance|encore|et .{3,30}))?|Bonne (?:journée|soirée|fin de semaine|semaine)|Cordialement|À bientôt|Au plaisir|À plus|Bien à (?:toi|vous)|Passe une belle journée)[.,!]?)$/u, '$1\n\n$2').trim();
  }

  const api = { traiter, joual, coller, ajouter, commande, finir, liste, courriel };
  if (typeof module !== 'undefined') module.exports = api; else monde.Texte = api;
})(this);
