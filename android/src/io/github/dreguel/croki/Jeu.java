package io.github.dreguel.croki;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.*;
import java.util.HashMap;

/** L'écran du jeu : une page web servie depuis le téléphone, donc jouable sans réseau. */
public class Jeu extends Activity {
  private static final int APK = 6;
  private static final String HOTE = "dreguel.github.io", CHEMIN = "/Croki/", PAGE = "https://" + HOTE + CHEMIN;
  private static final String GITHUB = "https://raw.githubusercontent.com/Dreguel/Croki/main/";
  /** L'APK d'essai se met à jour depuis la branche d'essai, pour vérifier le vrai trajet sans toucher aux joueurs. */
  private static final String GITHUB_ESSAI = "https://raw.githubusercontent.com/Dreguel/Croki/essais-android/";
  private static final String LIEN_APK = "https://github.com/Dreguel/Croki/raw/main/Croki.apk";

  /** Seule adresse extérieure que la page peut joindre : le classement. */
  private static final String CLASSEMENT = "lhhuyysxuuiaksvtafbd.supabase.co";

  private WebView web;
  private SharedPreferences prefs;
  private Maj maj;
  private volatile int active;       // 0 = version livrée avec l'appli
  private volatile int prete;        // téléchargée, pas encore affichée
  private volatile boolean enCours;
  private boolean apkPropose, attendDroit, pagePrete;
  private volatile int apkDispo;     // numéro de la nouvelle appli à installer, 0 sinon
  private Installeur inst;
  private long derniereVerif;
  private int livree;

  private final Maj.Source source = new Maj.Source() {
    public InputStream ouvrir(String nom) throws IOException {
      int v = active;
      return v == 0 ? getAssets().open("web/" + nom) : new FileInputStream(new File(maj.version(v), nom));
    }
  };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    // tablette : on peut la tourner. Téléphone : toujours debout.
    if (getResources().getConfiguration().smallestScreenWidthDp < 600) setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
    prefs = getSharedPreferences("maj", MODE_PRIVATE);
    boolean essai = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
    String base = essai ? GITHUB_ESSAI : GITHUB;
    maj = new Maj(new File(getFilesDir(), "web"), base);
    inst = new Installeur(this, base + "Croki.apk", new Installeur.Suivi() {
      public void etat(final String e, final int n) { runOnUiThread(new Runnable() { public void run() { dire("typeof majEtat==='function'&&majEtat('" + e + "'," + n + ")"); } }); }
    });
    new File(getFilesDir(), "web").mkdirs();
    try { livree = Maj.analyser(Maj.lire(getAssets().open("web/version.txt"))).version; } catch (Exception e) { livree = 0; }
    choisir();

    // seulement pour l'APK d'essai (outils/apk.sh avec ESSAI=1), jamais pour celui qu'on distribue
    if (essai) WebView.setWebContentsDebuggingEnabled(true);
    web = new WebView(this);
    web.setBackgroundColor(0xff12a0b8);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setHapticFeedbackEnabled(false);
    web.setLongClickable(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    web.addJavascriptInterface(new Pont(), "CrokiApp");
    web.setWebViewClient(new Client());
    setContentView(web);
    if (b == null || web.restoreState(b) == null) web.loadUrl(PAGE);
  }

  /** Prend la version téléchargée, sauf si elle n'a jamais réussi à démarrer : on revient alors à celle de l'appli. */
  private void choisir() {
    int v = prefs.getInt("active", 0);
    if (v <= livree || !new File(maj.version(v), "index.html").isFile()) v = 0;
    if (v != 0 && prefs.getInt("bonne", 0) != v) {
      int e = prefs.getInt("essais", 0) + 1;
      if (e > 3) { prefs.edit().putInt("refusee", v).putInt("active", 0).putInt("essais", 0).commit(); v = 0; }
      else prefs.edit().putInt("essais", e).commit();
    }
    active = v;
    maj.nettoyer(v);
  }

  private final class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
      Uri u = r.getUrl();
      if ("https".equals(u.getScheme()) && CLASSEMENT.equals(u.getHost())) return null;
      String p = u.getPath();
      if (HOTE.equals(u.getHost()) && p != null && p.startsWith(CHEMIN)) {
        String nom = p.substring(CHEMIN.length());
        if (nom.isEmpty()) nom = "index.html";
        if (nom.matches("[A-Za-z0-9_][A-Za-z0-9._-]*")) {
          try { return new WebResourceResponse(type(nom), texte(nom) ? "utf-8" : null, source.ouvrir(nom)); } catch (IOException e) { /* absent */ }
        }
      }
      return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }
    @Override public boolean shouldOverrideUrlLoading(WebView w, String url) {
      if (url.startsWith(PAGE)) return false;
      ouvrirLien(url);
      return true;
    }
  }

  private static boolean texte(String n) { return !(n.endsWith(".png") || n.endsWith(".woff2")); }

  private static String type(String n) {
    if (n.endsWith(".html")) return "text/html";
    if (n.endsWith(".js")) return "text/javascript";
    if (n.endsWith(".css")) return "text/css";
    if (n.endsWith(".png")) return "image/png";
    if (n.endsWith(".woff2")) return "font/woff2";
    if (n.endsWith(".webmanifest")) return "application/manifest+json";
    return "text/plain";
  }

  /** Ce que la page peut demander à l'appli. */
  private final class Pont {
    @JavascriptInterface public void pret() {
      if (active != 0) prefs.edit().putInt("bonne", active).putInt("essais", 0).apply();
      runOnUiThread(new Runnable() { public void run() { pagePrete = true; appliquer(); proposerApk(); } });
    }
    /** motif « marche,pause,marche » en ms, force de 1 à 255 */
    @JavascriptInterface public void vibre(String motif, int force) { vibrer(motif, force); }
    /** un coup sec, de 1 à 100 : à chaque lettre touchée ou croquée */
    @JavascriptInterface public void tac(int force) { coup(force); }
    @JavascriptInterface public String version() { return String.valueOf(active == 0 ? livree : active); }
    /** nouvelle version de l'appli : son numéro (0 s'il n'y en a pas), l'installer, donner le droit d'installer */
    @JavascriptInterface public int apkDispo() { return apkDispo; }
    @JavascriptInterface public void majApk() { if (apkDispo > 0) inst.lancer(apkDispo); }
    @JavascriptInterface public void majDroit() { runOnUiThread(new Runnable() { public void run() { attendDroit = true; inst.demanderDroit(); } }); }
    @JavascriptInterface public void partager(final String t) {
      runOnUiThread(new Runnable() { public void run() {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t);
        try { startActivity(Intent.createChooser(i, null)); } catch (RuntimeException e) { /* aucune appli de partage */ }
      } });
    }
  }

  private Boolean clics;   // le moteur sait-il faire de vrais clics (Android 11 et plus) ?

  private void coup(int force) {
    int f = Math.max(1, Math.min(100, force));
    try {
      Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
      if (v == null || !v.hasVibrator()) return;
      if (Build.VERSION.SDK_INT >= 30) {
        if (clics == null) clics = (Boolean) Vibrator.class.getMethod("areAllPrimitivesSupported", int[].class).invoke(v, new int[] { 1 });
        if (clics) {
          Class<?> e = Class.forName("android.os.VibrationEffect"), k = Class.forName("android.os.VibrationEffect$Composition");
          Object c = e.getMethod("startComposition").invoke(null);
          k.getMethod("addPrimitive", int.class, float.class).invoke(c, 1, 0.4f + 0.6f * f / 100f);   // 1 : PRIMITIVE_CLICK
          Vibrator.class.getMethod("vibrate", e, AudioAttributes.class).invoke(v, k.getMethod("compose").invoke(c), jeu());
          return;
        }
      }
    } catch (Exception e) { clics = false; }
    vibrer(String.valueOf(22 + f / 5), 125 + f * 13 / 10);
  }

  private static AudioAttributes jeu() {
    return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
  }

  private void vibrer(String motif, int force) {
    try {
      Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
      if (v == null || !v.hasVibrator()) return;
      String[] m = motif.split(",");
      int n = Math.min(m.length, 24), f = Math.max(1, Math.min(255, force));
      long[] t = new long[n + 1];
      int[] a = new int[n + 1];
      for (int i = 0; i < n; i++) { t[i + 1] = Math.max(1, Math.min(400, Long.parseLong(m[i].trim()))); a[i + 1] = i % 2 == 0 ? f : 0; }
      AudioAttributes u = jeu();
      if (Build.VERSION.SDK_INT >= 26) {
        Class<?> c = Class.forName("android.os.VibrationEffect");
        Object e = c.getMethod("createWaveform", long[].class, int[].class, int.class).invoke(null, t, a, -1);
        Vibrator.class.getMethod("vibrate", c, AudioAttributes.class).invoke(v, e, u);
      } else v.vibrate(t, -1, u);
    } catch (Exception e) { /* pas de vibreur utilisable */ }
  }

  private void ouvrirLien(String url) {
    if (url == null || !url.startsWith("https://")) return;   // jamais d'autre appli ouverte par une adresse bizarre
    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (RuntimeException e) { /* pas de navigateur */ }
  }

  private void verifier() {
    long t = System.currentTimeMillis();
    if (enCours || t - derniereVerif < 10 * 60 * 1000L && derniereVerif <= t && derniereVerif != 0) return;
    enCours = true;
    new Thread(new Runnable() { public void run() {
      try {
        final Maj.Liste l = maj.derniere();
        derniereVerif = System.currentTimeMillis();
        int ici = Math.max(Math.max(active, livree), prete);
        if (l.version > ici && l.version != prefs.getInt("refusee", 0)) {
          maj.installer(l, source);
          prefs.edit().putInt("active", l.version).putInt("essais", 0).commit();
          prete = l.version;
        }
        runOnUiThread(new Runnable() { public void run() { appliquer(); if (l.apk > APK) { apkDispo = l.apk; proposerApk(); } } });
      } catch (Exception e) { /* pas de réseau ou fichiers incomplets : on réessaiera */ }
      enCours = false;
    } }, "maj").start();
  }

  /** Affiche la nouvelle version tout de suite si on est au menu. Sinon elle attendra le prochain retour au jeu. */
  private void appliquer() {
    if (prete == 0 || prete == active || isFinishing()) return;
    web.evaluateJavascript("typeof rechargeable==='function'&&rechargeable()", new ValueCallback<String>() {
      public void onReceiveValue(String v) {
        if (!"true".equals(v) || prete == 0) return;
        choisir();
        prete = 0;
        pagePrete = apkPropose = false;
        web.loadUrl(PAGE);
      }
    });
  }

  private void dire(String js) { if (!isFinishing()) web.evaluateJavascript(js, null); }

  /** La page affiche elle-même la nouvelle version ; la petite boîte d'Android ne sert que si elle ne sait pas le faire. */
  private void proposerApk() {
    if (apkDispo == 0 || !pagePrete || apkPropose || isFinishing()) return;   // on attend que le jeu soit chargé
    apkPropose = true;
    web.evaluateJavascript("typeof majEtat==='function'?(majEtat('dispo'," + apkDispo + "),true):false", new ValueCallback<String>() {
      public void onReceiveValue(String v) {
        if ("true".equals(v) || isFinishing()) return;
        new AlertDialog.Builder(Jeu.this).setTitle(R.string.maj_titre).setMessage(R.string.maj_texte)
          .setPositiveButton(R.string.maj_oui, new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) { ouvrirLien(LIEN_APK); } })
          .setNegativeButton(R.string.maj_non, null).show();
      }
    });
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (Installeur.ACTION.equals(i.getAction())) inst.reponse(i);
  }

  @Override public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    if (f) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
  @Override protected void onResume() {
    super.onResume();
    web.onResume();
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    appliquer();
    verifier();
    if (attendDroit) {
      attendDroit = false;
      if (inst.autorise()) inst.lancer(apkDispo); else dire("typeof majEtat==='function'&&majEtat('droit',0)");
    } else if (inst.chezAndroid) web.postDelayed(new Runnable() { public void run() {
      // de retour au jeu sans réponse d'Android : on propose de recommencer
      if (inst.chezAndroid && hasWindowFocus()) { inst.chezAndroid = false; dire("typeof majEtat==='function'&&majEtat('attente',0)"); }
    } }, 2500);
  }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("typeof retour==='function'&&retour()", new ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }
}
