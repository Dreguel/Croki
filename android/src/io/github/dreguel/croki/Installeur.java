package io.github.dreguel.croki;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Nouvelle version de l'appli elle-même : téléchargée ici, puis confiée à Android, qui demande l'accord du joueur
 * et refuse tout fichier qui n'a pas la même signature que l'appli installée.
 */
final class Installeur {
  interface Suivi { void etat(String e, int n); }
  static final String ACTION = "io.github.dreguel.croki.MAJ";
  private static final int MUTABLE = 0x02000000, MAX = 60 * 1024 * 1024;   // PendingIntent.FLAG_MUTABLE (Android 12)

  private final Activity a;
  private final String url;
  private final Suivi suivi;
  private volatile boolean occupe;
  /** vrai entre la remise du fichier à Android et sa réponse */
  volatile boolean chezAndroid;
  /** mot de passe au hasard glissé dans la demande : une autre appli ne peut pas se faire passer pour la réponse d'Android */
  private volatile String jeton;

  Installeur(Activity a, String url, Suivi s) { this.a = a; this.url = url; suivi = s; }

  boolean autorise() {
    if (Build.VERSION.SDK_INT < 26) return true;
    try { return (Boolean) PackageManager.class.getMethod("canRequestPackageInstalls").invoke(a.getPackageManager()); } catch (Exception e) { return true; }
  }

  void demanderDroit() {
    try { a.startActivity(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + a.getPackageName()))); }
    catch (RuntimeException e) { suivi.etat("echec", 0); }
  }

  void lancer(final int version) {
    if (occupe) return;
    if (!autorise()) { suivi.etat("droit", 0); return; }
    occupe = true;
    new Thread(new Runnable() { public void run() {
      try {
        File f = new File(a.getCacheDir(), "croki-" + version + ".apk");
        if (!bon(f, version)) telecharger(f, version);
        if (!bon(f, version)) { f.delete(); throw new IOException("fichier inattendu"); }
        suivi.etat("installe", 100);
        remettre(f);
      } catch (Exception e) { suivi.etat("echec", 0); }
      occupe = false;
    } }, "apk").start();
  }

  private boolean bon(File f, int version) {
    PackageInfo p = f.isFile() ? a.getPackageManager().getPackageArchiveInfo(f.getPath(), 0) : null;
    return p != null && a.getPackageName().equals(p.packageName) && p.versionCode >= version;
  }

  private void telecharger(File f, int version) throws IOException {
    suivi.etat("dl", 0);
    HttpURLConnection c = (HttpURLConnection) new URL(url + "?v=" + version + "-" + System.currentTimeMillis()).openConnection();
    c.setConnectTimeout(12000);
    c.setReadTimeout(20000);
    c.setUseCaches(false);
    c.setRequestProperty("Accept-Encoding", "identity");
    try {
      if (c.getResponseCode() != 200) throw new IOException("réponse " + c.getResponseCode());
      long total = c.getContentLength(), fait = 0;
      int der = 0, n;
      byte[] b = new byte[32768];
      InputStream in = c.getInputStream();
      FileOutputStream o = new FileOutputStream(f);
      try {
        while ((n = in.read(b)) > 0) {
          o.write(b, 0, n);
          fait += n;
          if (fait > MAX) throw new IOException("trop gros");
          int k = total > 0 ? (int) (fait * 100 / total) : 0;
          if (k != der) { der = k; suivi.etat("dl", k); }
        }
        o.getFD().sync();
      } finally { o.close(); in.close(); }
      if (total > 0 && fait != total) throw new IOException("incomplet");
    } finally { c.disconnect(); }
  }

  private void remettre(File f) throws IOException {
    PackageInstaller pi = a.getPackageManager().getPackageInstaller();
    for (PackageInstaller.SessionInfo s : pi.getMySessions()) try { pi.abandonSession(s.getSessionId()); } catch (RuntimeException e) { /* déjà finie */ }
    PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
    p.setAppPackageName(a.getPackageName());
    int id = pi.createSession(p);
    PackageInstaller.Session s = pi.openSession(id);
    try {
      OutputStream o = s.openWrite("croki", 0, f.length());
      InputStream in = new FileInputStream(f);
      try {
        byte[] b = new byte[65536];
        int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        s.fsync(o);
      } finally { in.close(); o.close(); }
      Intent i = new Intent(a, Jeu.class).setAction(ACTION).putExtra("jeton", jeton = java.util.UUID.randomUUID().toString());
      chezAndroid = true;
      s.commit(PendingIntent.getActivity(a, id, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? MUTABLE : 0)).getIntentSender());
    } finally { s.close(); }
  }

  /** Réponse d'Android : il faut l'accord du joueur, il a refusé, ou ça a raté. En cas de réussite, l'appli est relancée neuve. */
  void reponse(Intent i) {
    if (!chezAndroid || jeton == null || !jeton.equals(i.getStringExtra("jeton"))) return;
    int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
    if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      Intent ok = i.getParcelableExtra(Intent.EXTRA_INTENT);
      try { a.startActivity(ok); } catch (RuntimeException e) { chezAndroid = false; suivi.etat("echec", 0); }
      return;
    }
    chezAndroid = false;
    if (st == PackageInstaller.STATUS_FAILURE_ABORTED) suivi.etat("attente", 0);
    else if (st != PackageInstaller.STATUS_SUCCESS) suivi.etat("echec", st);
  }
}
