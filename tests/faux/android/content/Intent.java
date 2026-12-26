package android.content; import java.util.*; public class Intent { public final Map<String,Object> x=new HashMap<>(); public Intent(String a){}
 public Intent putExtra(String k,String v){x.put(k,v);return this;} public Intent putExtra(String k,boolean v){x.put(k,v);return this;} public Intent putExtra(String k,int v){x.put(k,v);return this;}
 public Intent putStringArrayListExtra(String k,ArrayList<String> v){x.put(k,v);return this;} }
