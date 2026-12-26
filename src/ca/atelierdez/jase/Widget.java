package ca.atelierdez.jase;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** Quatre boutons sur l'écran d'accueil : un tap et ça écoute. */
public class Widget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setOnClickPendingIntent(R.id.w_note, ouvrir(c, "note"));
        v.setOnClickPendingIntent(R.id.w_liste, ouvrir(c, "liste"));
        v.setOnClickPendingIntent(R.id.w_texto, ouvrir(c, "texto"));
        v.setOnClickPendingIntent(R.id.w_courriel, ouvrir(c, "courriel"));
        m.updateAppWidget(ids, v);
    }
    private static PendingIntent ouvrir(Context c, String format) {
        Intent i = new Intent(c, Principale.class).setAction(Principale.DICTER + format).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
