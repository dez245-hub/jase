package ca.atelierdez.jase;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.telephony.SmsManager;
import java.util.ArrayList;

/** Envoi direct d'un texto, et suivi : parti ou raté. Android le range lui-même dans ton app Messages. */
public class Texto extends BroadcastReceiver {
    static Principale ecran;

    static SharedPreferences suivi(Context c) { return c.getSharedPreferences("textos", Context.MODE_PRIVATE); }

    static void envoyer(Context c, String id, String numero, String texte) {
        SmsManager sms = SmsManager.getDefault();
        ArrayList<String> bouts = sms.divideMessage(texte);
        suivi(c).edit().putString(id, "reste:" + bouts.size()).commit();
        ArrayList<PendingIntent> retours = new ArrayList<PendingIntent>();
        for (int i = 0; i < bouts.size(); i++) {
            Intent r = new Intent(c, Texto.class).setData(Uri.parse("jase://texto/" + id + "/" + i)).putExtra("id", id);
            retours.add(PendingIntent.getBroadcast(c, 0, r, PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE));
        }
        sms.sendMultipartTextMessage(numero, null, bouts, retours, null);
    }

    @Override public void onReceive(Context c, Intent i) {
        String id = i.getStringExtra("id");
        if (id == null) return;
        String etat = suivi(c).getString(id, "");
        if (!etat.startsWith("reste:")) return;
        if (getResultCode() == Activity.RESULT_OK) {
            int reste = Integer.parseInt(etat.substring(6)) - 1;
            etat = reste <= 0 ? "ok" : "reste:" + reste;
        } else {
            int code = getResultCode();
            etat = "rate:" + (code == SmsManager.RESULT_ERROR_RADIO_OFF ? "mode avion?"
                    : code == SmsManager.RESULT_ERROR_NO_SERVICE ? "pas de réseau" : "erreur " + code);
        }
        suivi(c).edit().putString(id, etat).commit();
        if (ecran != null) ecran.dire("textos", ecran.etatsTextos());
    }
}
