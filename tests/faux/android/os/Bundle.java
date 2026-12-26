package android.os; import java.util.*; public class Bundle { public Map<String,ArrayList<String>> m=new HashMap<>(); public ArrayList<String> getStringArrayList(String k){return m.get(k);} }
