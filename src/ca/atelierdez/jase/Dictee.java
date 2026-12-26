package ca.atelierdez.jase;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import java.util.List;

/**
 * Dictée continue. Le service vocal arrête de lui-même à chaque pause : on le repart aussitôt,
 * jusqu'à ce que la personne pèse sur stop (ou après un long silence).
 * Tout roule sur le fil principal.
 */
public class Dictee {
    public interface Sortie {
        void ecoute();                 // le micro est ouvert, tu peux parler
        void niveau(float db);
        void partiel(String texte);    // peut encore changer
        void phrase(String texte);     // définitif
        void fini(String souci);       // null = arrêt normal
    }

    static final long SILENCE_MAX = 45000;
    static final int ESSAIS_MAX = 3;

    private final Context ctx;
    private final Sortie sortie;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private List<ComponentName> moteurs = new ArrayList<ComponentName>();
    private int iMoteur;
    private String langue = "fr-CA";
    private boolean horsLigne;
    private ArrayList<String> mots = new ArrayList<String>();

    private SpeechRecognizer sr;
    private boolean actif, arretDemande;
    private int seance;                // chaque écoute a son numéro : les vieux rappels sont ignorés
    private int essais;
    private long derniereParole;
    private String dernierPartiel = "";

    public Dictee(Context ctx, Sortie sortie) { this.ctx = ctx; this.sortie = sortie; }

    public boolean active() { return actif; }

    /** @param moteurs services vocaux à essayer, dans l'ordre (vide = celui du téléphone) */
    public void demarrer(List<ComponentName> moteurs, String langue, boolean horsLigne, ArrayList<String> mots) {
        if (actif) return;
        fermer();
        this.moteurs = moteurs; this.langue = langue; this.horsLigne = horsLigne; this.mots = mots;
        actif = true; arretDemande = false; essais = 0; iMoteur = 0;
        derniereParole = SystemClock.elapsedRealtime();
        ecouter();
    }

    /** Arrêt en douceur : on attend la fin de la dernière phrase. */
    public void arreter() {
        if (!actif || arretDemande) return;
        arretDemande = true;
        final int s = seance;
        if (sr != null) { try { sr.stopListening(); } catch (RuntimeException e) { } }
        fil.postDelayed(new Runnable() { public void run() {
            if (actif && s == seance) { rendrePartiel(); terminer(null); }
        } }, 2500);
    }

    /** Arrêt sec : garde ce qui était déjà à l'écran. */
    public void couper() {
        if (!actif) return;
        rendrePartiel();
        terminer(null);
    }

    public void fermer() {
        seance++;
        fil.removeCallbacksAndMessages(null);
        if (sr != null) { try { sr.cancel(); sr.destroy(); } catch (RuntimeException e) { } sr = null; }
        actif = false;
    }

    private void terminer(String souci) { fermer(); sortie.fini(souci); }

    private void rendrePartiel() {
        String p = dernierPartiel; dernierPartiel = "";
        if (p.trim().length() > 0) sortie.phrase(p);
    }

    private void ecouter() {
        seance++;
        dernierPartiel = "";
        try {
            if (sr == null) {
                sr = moteurs.isEmpty() ? SpeechRecognizer.createSpeechRecognizer(ctx)
                        : SpeechRecognizer.createSpeechRecognizer(ctx, moteurs.get(iMoteur));
            }
            sr.setRecognitionListener(new Oreille(seance));
            sr.startListening(demande());
        } catch (RuntimeException e) {
            changerMoteur("Le service vocal veut pas partir. Vérifie que l'app Google est installée et activée.");
        }
    }

    private Intent demande() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, langue);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, langue);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, ctx.getPackageName());
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        if (horsLigne) i.putExtra("android.speech.extra.PREFER_OFFLINE", true);
        // Android 13 et plus; les autres versions ignorent ces options.
        i.putExtra("android.speech.extra.MASK_OFFENSIVE_WORDS", false);   // un sacre, ça s'écrit au complet
        i.putExtra("android.speech.extra.ENABLE_FORMATTING", "quality");  // ponctuation automatique
        if (!mots.isEmpty()) i.putStringArrayListExtra("android.speech.extra.BIASING_STRINGS", mots);
        return i;
    }

    private void repartir(long delai) {
        final int s = ++seance;
        fil.postDelayed(new Runnable() { public void run() { if (actif && s == seance) ecouter(); } }, delai);
    }

    private void neuf() {
        if (sr != null) { try { sr.cancel(); sr.destroy(); } catch (RuntimeException e) { } sr = null; }
    }

    private void changerMoteur(String souci) {
        if (iMoteur + 1 < moteurs.size()) { neuf(); iMoteur++; essais = 0; repartir(150); }
        else terminer(souci);
    }

    private void apresPhrase() {
        if (arretDemande) terminer(null);
        else if (SystemClock.elapsedRealtime() - derniereParole > SILENCE_MAX)
            terminer("J'ai fermé le micro : ça faisait un boutte que t'avais rien dit.");
        else repartir(40);
    }

    private void erreur(int code) {
        boolean avaitTexte = dernierPartiel.trim().length() > 0;
        rendrePartiel();
        if (arretDemande) { terminer(null); return; }
        if (avaitTexte) essais = 0;
        switch (code) {
            case 6: case 7:                                  // silence, ou rien compris
                apresPhrase(); return;
            case 1: case 2: case 4: case 11:                 // réseau, serveur
                neuf();
                if (++essais < ESSAIS_MAX) repartir(500 * essais);
                else terminer(code == 1 || code == 2
                    ? "Pas de réseau pour la reconnaissance vocale. Essaie « hors ligne » dans les réglages."
                    : "Le service vocal répond pas. Réessaie dans une minute.");
                return;
            case 3:
                terminer("Le micro est pris par une autre app (appel, enregistrement?)."); return;
            case 9:
                changerMoteur("Le service vocal a pas accès au micro. Donne la permission Micro à l'app Google."); return;
            case 10:
                terminer("Google trouve qu'on lui en demande trop. Attends une minute."); return;
            case 13:
                telecharger();
                changerMoteur("La langue est pas encore téléchargée sur ton téléphone. Le téléchargement est demandé, réessaie tantôt."); return;
            case 12:
                changerMoteur("Ce service vocal connaît pas cette langue-là."); return;
            default:                                         // 5 client, 8 occupé, inconnu
                neuf();
                if (++essais < ESSAIS_MAX) repartir(350 * essais);
                else changerMoteur("Le service vocal a planté (erreur " + code + "). Réessaie.");
        }
    }

    private void telecharger() {   // Android 13 et plus seulement
        try { SpeechRecognizer.class.getMethod("triggerModelDownload", Intent.class).invoke(sr, demande()); }
        catch (Exception e) { }
    }

    private static String premier(Bundle b) {
        if (b == null) return "";
        ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        String t = l == null || l.isEmpty() || l.get(0) == null ? "" : l.get(0);
        ArrayList<String> u = b.getStringArrayList("android.speech.extra.UNSTABLE_TEXT");
        if (u != null && !u.isEmpty() && u.get(0) != null) t += u.get(0);
        return t;
    }

    private class Oreille implements RecognitionListener {
        private final int s;
        Oreille(int s) { this.s = s; }
        private boolean vieux() { return !actif || s != seance; }

        public void onReadyForSpeech(Bundle b) { if (!vieux()) sortie.ecoute(); }
        public void onBeginningOfSpeech() { }
        public void onRmsChanged(float db) { if (!vieux()) sortie.niveau(db); }
        public void onBufferReceived(byte[] b) { }
        public void onEndOfSpeech() { }
        public void onEvent(int t, Bundle b) { }

        public void onPartialResults(Bundle b) {
            if (vieux()) return;
            String t = premier(b);
            if (t.trim().length() == 0) return;     // des versions envoient du vide entre deux
            derniereParole = SystemClock.elapsedRealtime();
            dernierPartiel = t;
            sortie.partiel(t);
        }

        public void onResults(Bundle b) {
            if (vieux()) return;
            String t = premier(b);
            if (t.trim().length() == 0) t = dernierPartiel;   // bogue connu : le final arrive vide
            dernierPartiel = "";
            if (t.trim().length() > 0) {
                derniereParole = SystemClock.elapsedRealtime();
                essais = 0;
                sortie.phrase(t);
                if (vieux()) return;                          // la phrase était peut-être une commande d'arrêt
            }
            apresPhrase();
        }

        public void onError(int code) { if (!vieux()) erreur(code); }
    }
}
