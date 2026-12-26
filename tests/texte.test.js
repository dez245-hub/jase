const { traiter: t, coller: c, commande: k } = require('../assets/texte.js');
let n = 0, rate = 0;
const v = (nom, eu, voulu) => { n++; if (eu !== voulu) { rate++; console.log(`RATÉ ${nom}\n  voulu ${JSON.stringify(voulu)}\n  eu    ${JSON.stringify(eu)}`); } };
const { joual } = require('../assets/texte.js'); const j = s => joual(s, 2), j1 = s => joual(s, 1), j3 = s => joual(s, 4), jm = s => joual(s, 3);
// ponctuation dictée
v('virgule', t('salut virgule ça va point d’interrogation'), 'salut, ça va?');
v('phrase suivante', t("c'est beau point d'exclamation on y va"), "c'est beau! On y va");
v('point fin', t('je pars demain point'), 'je pars demain.');
v('un bon point', t("t'as marqué un point"), "t'as marqué un point");
v('au point', t('faut mettre ça au point'), 'faut mettre ça au point');
v('point milieu', t('le point de vue'), 'le point de vue');
v('point à la ligne', t('fini point à la ligne on continue'), 'fini.\nOn continue');
v('paragraphe', t('un nouveau paragraphe deux'), 'un\n\nDeux');
v('pêche', t('la pêche à la ligne'), 'la pêche à la ligne');
v('tirets', t('épicerie nouveau tiret du lait nouveau tiret des œufs'), 'épicerie\n- Du lait\n- Des œufs');
v('guillemets', t('il a dit ouvrez les guillemets allô fermez les guillemets'), 'il a dit «\u00a0allô\u00a0»');
v('parenthèse', t('Jo ouvre la parenthèse le drummer ferme la parenthèse arrive'), 'Jo (le drummer) arrive');
v('google ponctue déjà', t('Ça va bien ? Oui !'), 'Ça va bien? Oui!');
v('nombres', t('3,5 kilos à 12:30'), '3,5 kilos à 12:30');
v('à la virgule près', t('pas à la virgule près'), 'pas à la virgule près');
v('deux points', c('Liste', t('deux points')), 'Liste\u00a0:');
v('deux points match', t("on a deux points"), 'on a deux points');
v('sacre intact', t('tabarnak que c’est beau'), "tabarnak que c'est beau");
// joual
v('chu', j('je suis fatigué'), 'chu fatigué');
v('chu pas', j('Je ne suis pas là'), 'Chu pas là');
v("j'ai pas", j("je n'ai pas le temps"), "j'ai pas le temps");
v("y'a pas", j("il n'y a pas de problème"), "y'a pas de problème");
v("y'a", j('il y a du monde'), "y'a du monde");
v("t'es", j("tu es où"), "t'es où");
v("t'as pas", j("tu n'as pas fini"), "t'as pas fini");
v('tu essaies', j('tu essaies ça'), 'tu essaies ça');
v('pis', j('je mange et puis je pars'), "j'mange pis je pars");
v('depuis', j('depuis hier'), 'depuis hier');
v("j'sais pas", j('je ne sais pas'), "j'sais pas");
v('le vois pas', j('je ne le vois pas'), "j'le vois pas");
v('faut', j3('il faut y aller maintenant'), 'faut y aller astheure');
v('je hais', j('je hais ça'), 'je hais ça');
v('petite', j('une petite bière'), "une p'tite bière");
v('sans joual', t('je suis fatigué'), 'je suis fatigué');
// les crans
const P = 'Je ne suis pas là';
v('cran 0', joual(P, 0), P); v('cran 1', j1(P), 'Je suis pas là'); v('cran 2', j(P), 'Chu pas là'); v('cran 3', jm(P), "J'pas là"); v('cran 4', j3(P), "Ch'pas là");
v('je sais pas 3', j3('Je ne sais pas'), 'Chais pas'); v('je pense 2', j('je pense que je peux'), "j'pense que j'peux"); v('je pense 3', j3('je pense que je veux ça'), "ch'pense que j'veux ça");
v('il 3', j3("Il est parti et puis il va revenir"), "Y'est parti pis y va revenir"); v('il y a 3', j3("il n'y a rien ici"), "y'a rien icitte");
v("qu'il", j3("s'il vient, qu'il entre"), "s'il vient, qu'il entre"); v('peux-tu', j3('Puis-je entrer'), 'Puis-je entrer'); v('dis-moi', j3('dis-moi ça'), 'dis-moi ça');
v('froid', j3('il fait froid avec toi dans les rues'), "y fait frette avec toé dins rues"); v('un froid', j3('un froid'), 'un froid');
for (const x of [P, "Il n'y a pas de problème, je vais y aller tout de suite", "je ne sais pas si je peux", "Je pense que tu as raison et puis moi je pars", "Je te parle de cette petite affaire"])
  for (const c of [1, 2, 3, 4]) { v(`stable ${c}: ${x}`, joual(joual(x, c), c), joual(x, c)); v(`monte ${c}: ${x}`, joual(joual(x, c - 1), c), joual(x, c)); }
v('magané', jm("je suis pas sûr mais je travaille demain et je sais pas où il va"), "j'pas sûr mais j'travaille demain et j'sais pas où y va");
v('magané affirmatif', jm('je suis là'), 'chu là'); v('magané sais', jm('Je ne pense pas que je peux'), "J'pense pas que j'peux"); v("ch'te", j3('je te dis'), "ch'te dis"); v("j'ai", j3("j'ai faim"), "j'ai faim");
// premières impressions de Dez
v("c't'un", j3("C'est un test de show"), "C't'un test de show"); v("c't'une", j3("c'est une belle affaire"), "c't'une belle affaire"); v("c'est unique", j3("c'est unique"), "c'est unique");
v('quessé', j3("Qu'est-ce que tu veux dire"), 'Quessé tu veux dire'); v('quessé sans tiret', j3("Qu'est ce que tu veux dire"), 'Quessé tu veux dire');
v('quessé il', j3("qu'est-ce qu'il fait"), 'quessé y fait'); v('quessé ça', j3("qu'est-ce que c'est que ça"), 'quessé ça'); v('quessé je', j3("qu'est-ce que je fais"), "quessé ch'fais"); v('quessé qui', j3("qu'est-ce qui se passe"), 'quessé qui se passe');
v('quessé magané', jm("Qu'est-ce que tu veux dire"), "Qu'est-ce que tu veux dire");
v('quessé stable', j3(j3("C'est un show, qu'est-ce que tu veux")), j3("C'est un show, qu'est-ce que tu veux"));
// lexique
v('lexique', t('avec shred corps ce soir', { lexique: [{ de: 'shred corps', a: 'Shredcore' }] }), 'avec Shredcore ce soir');
v('lexique $', t('ça coûte piastre', { lexique: [{ de: 'piastre', a: '$&' }] }), 'ça coûte $&');
v('lexique mot entier', t('le chalet', { lexique: [{ de: 'chat', a: 'X' }] }), 'le chalet');
// collage
v('début', c('', 'allô'), 'Allô');
v('suite', c('Allô', 'Je suis là'), 'Allô je suis là');
v('nom propre', c('Allô', 'Viv est là'), 'Allô Viv est là');
v('après point', c('Fini.', 'on part'), 'Fini. On part');
v('virgule seule', c('Allô', t('virgule')), 'Allô,');
v('point double', c('Allô.', t('point')), 'Allô.');
v('ligne', c('Allô', t('nouvelle ligne')), 'Allô\n');
v('après ligne', c('Allô\n', 'ça va'), 'Allô\nÇa va');
// nettoyage et finale
const nn = s => t(s, { nettoyer: true });
v('euh', nn('euh je je pense que euh oui'), 'je pense que oui');
v('nous nous', nn('nous nous sommes vus'), 'nous nous sommes vus');
const { finir: f, liste: l, courriel: m } = require('../assets/texte.js');
v('finir', f('On part demain'), 'On part demain.');
v('finir déjà', f('Ok!'), 'Ok!');
v('question', f("Salut. Est-ce que t'es là"), "Salut. Est-ce que t'es là?");
v('question sans tiret', f("Qu'est ce que tu veux dire"), "Qu'est ce que tu veux dire?");
v('question tu', f("T'as-tu du lait"), "T'as-tu du lait?");
v('question tu 2', f("Tu viens-tu souper"), "Tu viens-tu souper?");
v('pas question', f("Quand tu viens tu apportes du lait"), "Quand tu viens tu apportes du lait.");
// épicerie
v('épicerie', l("du lait des œufs deux pains et du beurre de pinottes"), 'Lait\nŒufs\n2 pains\nBeurre de pinottes');
v('épicerie virgules', l("faut du lait, du fromage en grains, 12 œufs pis une douzaine de bagels."), 'Lait\nFromage en grains\n12 œufs\nDouzaine de bagels');
v('épicerie de', l("un paquet de 12 saucisses de l'eau minérale"), "Paquet de 12 saucisses\nEau minérale");
v('épicerie sauce', l("sauce à la tomate trois boîtes de thon"), 'Sauce à la tomate\n3 boîtes de thon');
v('épicerie doublon', l('du lait des bananes', 'Lait\nPain'), 'Bananes');
v('épicerie décimale', l('1,5 kilo de bœuf haché'), '1,5 kilo de bœuf haché');
v('épicerie stable', l('2 pains\nBeurre de pinottes'), '2 pains\nBeurre de pinottes');
// courriel
const c1 = m("Bonjour Marc-André la rencontre est demain. Peux-tu confirmer? Merci beaucoup.");
v('courriel', c1, "Bonjour Marc-André,\n\nLa rencontre est demain. Peux-tu confirmer?\n\nMerci beaucoup.");
v('courriel stable', m(c1), c1);
v('courriel sans nom', m('Bonjour, je vous écris.'), 'Bonjour,\n\nJe vous écris.');
// faux départ, mot mal compris, puis correction (texte inventé)
const { ajouter } = require('../assets/texte.js');
const dicte = (...p) => p.reduce((a, x) => ajouter(a, x, { nettoyer: true }), '');
const voulu = "Oublie pas de ramener le câble qui traîne dans le garage, comme d'habitude.";
v('garage', dicte("pas de ramener le câble... Oublie pas de ramener le câble qui traîne dans le carnage, comme d'habitude. Là.", 'Garage. Garage, je veux dire.'), voulu);
v('garage en bouts', dicte("pas de ramener le câble", "oublie pas de ramener le câble qui traîne dans le carnage, comme d'habitude.", 'là', 'garage je veux dire'), voulu);
v('mercredi', dicte('on se voit mardi je veux dire mercredi'), 'On se voit mercredi');
v('mercredi après', dicte('on se voit mardi', 'je veux dire mercredi'), 'On se voit mercredi');
v('vrai je veux dire', dicte("c'est pas ce que je veux dire"), "C'est pas ce que je veux dire");
v('je veux dire long', dicte("c'est beau, je veux dire, j'aime vraiment ça beaucoup"), "C'est beau, je veux dire, j'aime vraiment ça beaucoup");
v('répétition voulue', dicte('il faut que je mange', 'il faut que je dorme'), 'Il faut que je mange il faut que je dorme');
v('faux départ', dicte('je voulais', 'je voulais te dire allô'), 'Je voulais te dire allô');
v('tsé', dicte('un peu comme quand je te parle ici tsé'), 'Un peu comme quand je te parle ici');
v('là utile', dicte('mets ça là'), 'Mets ça là');
// les « là » et les « euhm »
for (const [a, b] of [
  ["j'ai été au magasin là pis j'ai euhm acheté du pain là", "J'ai été au magasin pis j'ai acheté du pain"],
  ["là je m'en vas là là", "Je m'en vas"], ["ben là, c'est correct, là, on verra", "Ben, c'est correct, on verra"],
  ['chu là', 'Chu là'], ["t'es là", "T'es là"], ["je suis pas là demain", "Je suis pas là demain"], ["c'est là que ça se passe", "C'est là que ça se passe"],
  ['cette affaire-là est là-bas', 'Cette affaire-là est là-bas'], ["d'ici là on attend", "D'ici là on attend"], ['va voir là où on était', 'Va voir là où on était'],
  ['on va y aller euh demain là', 'On va y aller demain'], ['regarde là-dedans', 'Regarde là-dedans'], ['là là', ''], ['heum oui', 'Oui'], ['un plateau en laiton', 'Un plateau en laiton']])
  v('là : ' + a, dicte(a), b);
// commandes
v('efface', k('Efface ça.'), 'efface'); v('efface texte', k('efface ça de la liste'), null); v('stop', k('arrête la dictée'), 'arrete');
console.log(`Texte : ${n - rate}/${n}`); process.exit(rate ? 1 : 0);
