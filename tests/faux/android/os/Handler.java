package android.os; import java.util.*; public class Handler { static class E{long t;Runnable r;} static List<E> q=new ArrayList<>(); public Handler(Looper l){}
 public boolean postDelayed(Runnable r,long d){E e=new E();e.t=SystemClock.t+d;e.r=r;q.add(e);return true;} public void removeCallbacksAndMessages(Object o){q.clear();}
 public static void avancer(long ms){long fin=SystemClock.t+ms;while(true){E p=null;for(E e:q)if(e.t<=fin&&(p==null||e.t<p.t))p=e;if(p==null)break;q.remove(p);SystemClock.t=Math.max(SystemClock.t,p.t);p.r.run();}SystemClock.t=fin;} }
