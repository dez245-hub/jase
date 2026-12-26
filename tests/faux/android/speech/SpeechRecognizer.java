package android.speech; import android.content.*; public class SpeechRecognizer { public static final String RESULTS_RECOGNITION="results_recognition";
 public static SpeechRecognizer dernier; public static int crees=0,detruits=0,departs=0; public String moteur; public RecognitionListener l; public Intent i;
 public static SpeechRecognizer createSpeechRecognizer(Context c){return createSpeechRecognizer(c,new ComponentName("defaut",""));}
 public static SpeechRecognizer createSpeechRecognizer(Context c,ComponentName n){crees++;dernier=new SpeechRecognizer();dernier.moteur=n.p;return dernier;}
 public void setRecognitionListener(RecognitionListener l){this.l=l;} public void startListening(Intent i){this.i=i;departs++;} public void stopListening(){} public void cancel(){} public void destroy(){detruits++;} public void triggerModelDownload(Intent i){} }
