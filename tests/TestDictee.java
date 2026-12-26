import android.content.*; import android.os.*; import android.speech.*; import ca.atelierdez.jase.Dictee; import java.util.*;
public class TestDictee {
  static int n, rate; static StringBuilder j = new StringBuilder();
  static void v(String nom, Object voulu, Object eu) { n++; if (!voulu.equals(eu)) { rate++; System.out.println("RATÉ " + nom + "\n  voulu " + voulu + "\n  eu    " + eu); } }
  static Bundle b(String t) { Bundle b = new Bundle(); if (t != null) b.m.put("results_recognition", new ArrayList<>(Arrays.asList(t))); return b; }
  static RecognitionListener l() { return SpeechRecognizer.dernier.l; }
  static String pris() { String s = j.toString(); j.setLength(0); return s; }
  public static void main(String[] a) {
    Dictee d = new Dictee(new Context(), new Dictee.Sortie() {
      public void ecoute() { } public void niveau(float x) { } public void partiel(String t) { }
      public void phrase(String t) { j.append("[" + t + "]"); } public void fini(String s) { j.append(s == null ? "FIN" : "SOUCI"); } });
    List<ComponentName> m = Arrays.asList(new ComponentName("google", ""), new ComponentName("local", ""));
    ArrayList<String> mots = new ArrayList<>(Arrays.asList("Shredcore"));
    d.demarrer(m, "fr-CA", false, mots);
    v("langue", "fr-CA", SpeechRecognizer.dernier.i.x.get("d"));
    v("sacres", false, SpeechRecognizer.dernier.i.x.get("android.speech.extra.MASK_OFFENSIVE_WORDS"));
    RecognitionListener vieux = l();
    l().onPartialResults(b("allô")); l().onResults(b("allô toi")); Handler.avancer(100);
    v("repart après une pause", 2, SpeechRecognizer.departs); v("sans recréer le service", 1, SpeechRecognizer.crees);
    vieux.onResults(b("fantôme")); vieux.onError(5);
    l().onPartialResults(b("dernier bout")); l().onPartialResults(b("")); l().onResults(b(null)); Handler.avancer(100);
    v("final vide récupéré, vieux rappels ignorés", "[allô toi][dernier bout]", pris());
    l().onPartialResults(b("coupé net")); l().onError(7); Handler.avancer(100);
    v("erreur garde le texte", "[coupé net]", pris()); v("toujours actif", true, d.active());
    d.arreter(); l().onResults(b("fin de phrase")); v("arrêt attend la fin", "[fin de phrase]FIN", pris());
    int dep = SpeechRecognizer.departs; Handler.avancer(5000); v("rien ne repart après l'arrêt", dep, SpeechRecognizer.departs); v("tout est détruit", SpeechRecognizer.crees, SpeechRecognizer.detruits);
    d.demarrer(m, "fr-CA", false, mots); l().onPartialResults(b("muet")); d.arreter(); Handler.avancer(3000); v("service muet à l'arrêt", "[muet]FIN", pris());
    d.demarrer(m, "fr-CA", false, mots); l().onPartialResults(b("je sors")); d.couper(); v("quitter l'app garde le texte", "[je sors]FIN", pris());
    d.demarrer(m, "fr-CA", false, mots); l().onError(9); Handler.avancer(500); v("change de service", "local", SpeechRecognizer.dernier.moteur);
    l().onResults(b("ok")); Handler.avancer(100); v("continue", "[ok]", pris()); l().onError(12); v("plus de service", "SOUCI", pris());
    d.demarrer(m, "fr-CA", false, mots); for (int i = 0; i < 3; i++) { l().onError(2); Handler.avancer(3000); } v("réseau : abandonne après 3", "SOUCI", pris()); v("inactif", false, d.active());
    d.demarrer(m, "fr-CA", false, mots); int k = 0; while (d.active() && k++ < 50) { Handler.avancer(5000); if (d.active()) l().onError(6); } v("long silence", "SOUCI", pris()); v("après ~45 s", true, k >= 9 && k <= 11);
    d.demarrer(m, "fr-CA", false, mots); for (int i = 0; i < 40; i++) { Handler.avancer(3000); l().onResults(b("p")); Handler.avancer(100); } v("2 minutes de suite", true, d.active()); d.fermer();
    System.out.println("Dictée : " + (n - rate) + "/" + n); System.exit(rate > 0 ? 1 : 0);
  }
}
