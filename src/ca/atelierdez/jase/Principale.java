package ca.atelierdez.jase;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** L'écran unique. L'interface est dans assets/index.html; ici, le pont avec le téléphone. */
public class Principale extends Activity implements Dictee.Sortie {
    static final String DICTER = "ca.atelierdez.jase.dicter.";   // + note, liste, texto ou courriel
    private static final int P_MICRO = 1, P_SMS = 2, R_CONTACT = 3, R_ECRIRE = 4, R_LIRE = 5;

    private WebView web;
    private Dictee dictee;
    private AudioManager son;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private boolean pret, premiereEcoute;
    private String actionEnAttente, aEcrire;
    private JSONObject demandeMicro, demandeSms;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        son = (AudioManager) getSystemService(AUDIO_SERVICE);
        rendreSon();                                   // si l'app avait planté avec le son coupé
        dictee = new Dictee(this, this);
        Texto.ecran = this;
        web = new WebView(this);
        web.setBackgroundColor(0xFF111826);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
        });
        web.addJavascriptInterface(new Pont(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        if (b == null) noter(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); noter(i); }

    private void noter(Intent i) {
        String a = i == null ? null : i.getAction();
        if (i != null && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        if (a == null || !a.startsWith(DICTER)) return;
        actionEnAttente = a.substring(DICTER.length());
        livrerAction();
    }

    private boolean visible;
    private void livrerAction() {
        if (!pret || !visible || actionEnAttente == null) return;
        dire("action", actionEnAttente); actionEnAttente = null;
    }

    @Override protected void onResume() {
        super.onResume(); visible = true;
        if (pret) dire("textos", etatsTextos());
        livrerAction();
    }

    @Override protected void onPause() {
        visible = false;
        dictee.couper();                               // jamais de micro ouvert en arrière-plan
        if (pret) dire("pause", "");
        super.onPause();
    }

    @Override protected void onDestroy() {
        dictee.fermer(); fil.removeCallbacksAndMessages(null); rendreSon();
        if (Texto.ecran == this) Texto.ecran = null;
        web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("Jase.retour()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String r) { if (!"true".equals(r)) moveTaskToBack(true); }
        });
    }

    /** Envoie un événement à l'interface. */
    void dire(final String quoi, final String valeur) {
        runOnUiThread(new Runnable() { public void run() {
            web.evaluateJavascript("Jase.recevoir(" + JSONObject.quote(quoi) + "," + JSONObject.quote(valeur) + ")", null);
        } });
    }

    // ---------- dictée ----------
    @Override public void ecoute() {
        dire("ecoute", "");
        if (premiereEcoute) {                          // le premier bip dit « vas-y »; on coupe les suivants
            premiereEcoute = false;
            fil.postDelayed(new Runnable() { public void run() { if (dictee.active()) couperSon(); } }, 500);
        }
    }
    @Override public void niveau(float db) { dire("niveau", String.valueOf(Math.max(0f, Math.min(1f, (db + 2f) / 12f)))); }
    @Override public void partiel(String t) { dire("partiel", t); }
    @Override public void phrase(String t) { dire("phrase", t); }
    @Override public void fini(String souci) {
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        fil.postDelayed(new Runnable() { public void run() { if (!dictee.active()) rendreSon(); } }, 600);
        dire("fini", souci == null ? "" : souci);
    }

    private SharedPreferences prefs() { return getSharedPreferences("jase", MODE_PRIVATE); }

    private boolean bipsCoupes;
    private void couperSon() {
        if (!bipsCoupes) return;
        try {
            if (son.isStreamMute(AudioManager.STREAM_MUSIC)) return;
            prefs().edit().putBoolean("sonCoupe", true).commit();
            son.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, 0);
        } catch (SecurityException e) { }
    }
    private void rendreSon() {
        if (!prefs().getBoolean("sonCoupe", false)) return;
        try { son.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0); } catch (SecurityException e) { }
        prefs().edit().putBoolean("sonCoupe", false).commit();
    }

    private List<ResolveInfo> services() {
        return getPackageManager().queryIntentServices(new Intent("android.speech.RecognitionService"), 0);
    }
    private static final String GOOGLE = "com.google.android.googlequicksearchbox", GOOGLE_LOCAL = "com.google.android.tts";

    /** Choix de la personne d'abord, puis Google en ligne, Google sur l'appareil, et le reste. */
    private List<ComponentName> moteurs(String choix, boolean horsLigne) {
        List<ComponentName> l = new ArrayList<ComponentName>();
        String[] ordre = { choix, horsLigne ? GOOGLE_LOCAL : GOOGLE, horsLigne ? GOOGLE : GOOGLE_LOCAL, null };
        List<ResolveInfo> s = services();
        for (String p : ordre) for (ResolveInfo r : s) {
            if (r.serviceInfo == null || !r.serviceInfo.exported) continue;
            ComponentName c = new ComponentName(r.serviceInfo.packageName, r.serviceInfo.name);
            if ((p == null || p.equals(c.getPackageName())) && !l.contains(c)) l.add(c);
        }
        return l;
    }

    private void lancerDictee(JSONObject o) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            demandeMicro = o;
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, P_MICRO);
            return;
        }
        boolean local = o.optBoolean("horsLigne");
        List<ComponentName> m = moteurs(o.optString("moteur"), local);
        if (m.isEmpty()) {
            dire("fini", "Aucun service de reconnaissance vocale trouvé. Installe ou active l'app Google.");
            return;
        }
        ArrayList<String> mots = new ArrayList<String>();
        JSONArray a = o.optJSONArray("mots");
        for (int i = 0; a != null && i < a.length() && i < 100; i++) mots.add(a.optString(i));
        bipsCoupes = o.optBoolean("sansBip"); premiereEcoute = true;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        dictee.demarrer(m, o.optString("langue", "fr-CA"), local, mots);
    }

    // ---------- textos ----------
    String etatsTextos() {
        JSONObject o = new JSONObject();
        try { for (Map.Entry<String, ?> e : Texto.suivi(this).getAll().entrySet()) o.put(e.getKey(), e.getValue()); }
        catch (JSONException e) { }
        return o.toString();
    }

    private void envoyerTexto(JSONObject o) {
        if (checkSelfPermission(Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
            demandeSms = o;
            requestPermissions(new String[] { Manifest.permission.SEND_SMS }, P_SMS);
            return;
        }
        String id = o.optString("id");
        try { Texto.envoyer(this, id, o.optString("numero"), o.optString("texte")); }
        catch (RuntimeException e) {
            Texto.suivi(this).edit().putString(id, "rate:envoi refusé par le téléphone").commit();
        }
        dire("textos", etatsTextos());
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        boolean oui = r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED;
        if (code == P_MICRO && demandeMicro != null) {
            JSONObject o = demandeMicro; demandeMicro = null;
            if (oui) lancerDictee(o); else { dire("fini", ""); dire("refus", "micro"); }
        } else if (code == P_SMS && demandeSms != null) {
            JSONObject o = demandeSms; demandeSms = null;
            if (oui) envoyerTexto(o); else dire("refus", "sms:" + o.optString("id"));
        }
    }

    // ---------- fichiers et contacts ----------
    private void lancer(Intent i, int code) {
        try { if (code == 0) startActivity(i); else startActivityForResult(i, code); }
        catch (ActivityNotFoundException e) { dire("message", "Ton téléphone a pas d'app pour faire ça."); }
    }

    @Override protected void onActivityResult(int code, int res, Intent d) {
        super.onActivityResult(code, res, d);
        if (res != RESULT_OK || d == null || d.getData() == null) return;
        Uri u = d.getData();
        try {
            if (code == R_CONTACT) {
                Cursor c = getContentResolver().query(u, new String[] { Phone.DISPLAY_NAME, Phone.NUMBER }, null, null, null);
                if (c == null) return;
                try {
                    if (c.moveToFirst()) dire("contact", new JSONObject()
                            .put("nom", c.getString(0)).put("numero", c.getString(1)).toString());
                } finally { c.close(); }
            } else if (code == R_ECRIRE && aEcrire != null) {
                OutputStream s = getContentResolver().openOutputStream(u, "wt");
                try { s.write(aEcrire.getBytes("UTF-8")); } finally { s.close(); }
                aEcrire = null; dire("message", "C'est enregistré.");
            } else if (code == R_LIRE) {
                InputStream s = getContentResolver().openInputStream(u);
                try { dire("restaurer", lireTout(s)); } finally { s.close(); }
            }
        } catch (Exception e) { dire("message", "Ça a pas marché : " + e.getMessage()); }
    }

    private static String lireTout(InputStream s) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] t = new byte[16384]; int n;
        while ((n = s.read(t)) > 0) o.write(t, 0, n);
        return o.toString("UTF-8");
    }

    private void surEcran(Runnable r) { runOnUiThread(r); }

    /** Ce que l'interface peut demander au téléphone. */
    private class Pont {
        @JavascriptInterface public void pret() {
            surEcran(new Runnable() { public void run() { pret = true; dire("textos", etatsTextos()); livrerAction(); } });
        }
        @JavascriptInterface public String lire() {
            File f = new File(getFilesDir(), "jase.json");
            if (!f.exists()) return "";
            try { InputStream s = new FileInputStream(f); try { return lireTout(s); } finally { s.close(); } }
            catch (IOException e) { return "illisible"; }       // pas du JSON : l'interface va mettre le fichier de côté
        }
        @JavascriptInterface public void mettreDeCote() {
            new File(getFilesDir(), "jase.json").renameTo(new File(getFilesDir(), "jase-illisible-" + System.currentTimeMillis() + ".json"));
        }
        @JavascriptInterface public synchronized boolean ecrire(String json) {
            File t = new File(getFilesDir(), "jase.tmp");          // fichier temporaire puis renommage : jamais à moitié écrit
            try {
                FileOutputStream s = new FileOutputStream(t);
                try { s.write(json.getBytes("UTF-8")); s.getFD().sync(); } finally { s.close(); }
                return t.renameTo(new File(getFilesDir(), "jase.json"));
            } catch (IOException e) { return false; }
        }
        @JavascriptInterface public void dicter(final String options) {
            surEcran(new Runnable() { public void run() {
                try { lancerDictee(new JSONObject(options)); } catch (JSONException e) { dire("fini", "Réglages illisibles."); }
            } });
        }
        @JavascriptInterface public void arreter() { surEcran(new Runnable() { public void run() { dictee.arreter(); } }); }
        @JavascriptInterface public void couper() { surEcran(new Runnable() { public void run() { dictee.couper(); } }); }
        @JavascriptInterface public String services() {
            JSONArray a = new JSONArray();
            PackageManager pm = getPackageManager();
            try {
                for (ResolveInfo r : Principale.this.services()) {
                    if (r.serviceInfo == null || !r.serviceInfo.exported) continue;
                    a.put(new JSONObject().put("id", r.serviceInfo.packageName)
                            .put("nom", r.serviceInfo.applicationInfo.loadLabel(pm).toString()));
                }
            } catch (JSONException e) { }
            return a.toString();
        }
        @JavascriptInterface public void texto(final String o) {
            surEcran(new Runnable() { public void run() {
                try { envoyerTexto(new JSONObject(o)); } catch (JSONException e) { }
            } });
        }
        @JavascriptInterface public void oublierTexto(String id) { Texto.suivi(Principale.this).edit().remove(id).apply(); }
        @JavascriptInterface public void parMessages(final String numero, final String texte) {
            surEcran(new Runnable() { public void run() {
                lancer(new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", numero, null)).putExtra("sms_body", texte), 0);
            } });
        }
        @JavascriptInterface public void tic() {                    // le petit clic du bouton à crans
            surEcran(new Runnable() { public void run() { web.performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK); } });
        }
        @JavascriptInterface public void contact() {
            surEcran(new Runnable() { public void run() { lancer(new Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), R_CONTACT); } });
        }
        @JavascriptInterface public void copier(final String t) {
            surEcran(new Runnable() { public void run() {
                ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Jase", t));
            } });
        }
        @JavascriptInterface public void partager(final String titre, final String t, final String app) {
            surEcran(new Runnable() { public void run() {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t);
                if (titre.length() > 0) i.putExtra(Intent.EXTRA_SUBJECT, titre);
                if (app.length() > 0) try { startActivity(new Intent(i).setPackage(app)); return; }
                    catch (ActivityNotFoundException e) { }              // pas installée : menu Partager ordinaire
                lancer(Intent.createChooser(i, "Partager"), 0);
            } });
        }
        @JavascriptInterface public void courriel(final String a, final String objet, final String corps) {
            surEcran(new Runnable() { public void run() {
                Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + Uri.encode(a, "@,")
                        + "?subject=" + Uri.encode(objet) + "&body=" + Uri.encode(corps)));
                if (a.length() > 0) i.putExtra(Intent.EXTRA_EMAIL, a.split("[,; ]+"));
                lancer(i.putExtra(Intent.EXTRA_SUBJECT, objet).putExtra(Intent.EXTRA_TEXT, corps), 0);
            } });
        }
        @JavascriptInterface public void enregistrer(final String nom, final String type, final String contenu) {
            surEcran(new Runnable() { public void run() {
                aEcrire = contenu;
                lancer(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(type).putExtra(Intent.EXTRA_TITLE, nom), R_ECRIRE);
            } });
        }
        @JavascriptInterface public void ouvrirSauvegarde() {
            surEcran(new Runnable() { public void run() {
                lancer(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), R_LIRE);
            } });
        }
        @JavascriptInterface public void reglagesApp() {
            surEcran(new Runnable() { public void run() {
                lancer(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)), 0);
            } });
        }
    }
}
