package io.github.dreguel.croki;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Mise à jour du jeu sans réinstaller l'appli. Lit version.txt sur GitHub, télécharge les fichiers qui ont changé,
 * vérifie l'empreinte de chacun, et ne garde la nouvelle version que si tout est complet.
 */
final class Maj {
  interface Source { InputStream ouvrir(String nom) throws IOException; }

  static final class Liste {
    int version, apk;
    final Map<String, String> fichiers = new LinkedHashMap<String, String>();
  }

  private static final int MAX = 30 * 1024 * 1024;
  /** Clé publique de l'éditeur : une liste qui n'est pas signée avec la clé privée (jamais dans ce dépôt) est refusée,
   *  même si quelqu'un prenait le contrôle du compte GitHub. */
  private static final String CLE_PUBLIQUE = 
    "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEArW4c1UNiGPOIR0BjFgtODe0sylhHtugwqMn6hRVN4pb1n4HEOTu740rd" +
    "tT4MGPEQjubAx3egtYNoqtEj1iQV755if2MiQ1Bo3Zh/qxroMHLi1I5neDIa6o6kTAtPlypiGpJ/a61FDMqLe1lTNFc88gyy63FP" +
    "2/tRnn3oLiAICg9w4jtsXXYC7LHmJDWePHv2SLNSgGtg9yDUDszznLnoUS3NkxJxm7o5CDEdrm7mERku997wvUvYpAxQ5roLpneV" +
    "IVBx27XvV1caTIufDqZKDF8bBeGxzRDOCK/Cvz7y9pWLkf7SrHPj36qDMPoDeXFzLUXYUKdsWSRKZsrrNk2BvnXT8/rVEI/CcU8s" +
    "FDWKYfkc7AdrR3pZrKhRyIJqlhowJypRCpH/i3JmgiMsHuOtVGLBG4QKCvUUiYeJAJe8YRYTTmAphuL2krLiq31+edb+Iia0w8IT" +
    "SjpEnWfpOdZPIgQFxPyiIe2WX9xiL6kfq5JMqkeEW1GrryY5ZikYYhDNAgMBAAE=";
  private final File dossier;
  private final String base;

  Maj(File dossier, String base) { this.dossier = dossier; this.base = base; }

  static byte[] lire(InputStream in) throws IOException {
    try {
      ByteArrayOutputStream o = new ByteArrayOutputStream();
      byte[] b = new byte[16384];
      int n;
      while ((n = in.read(b)) > 0) {
        o.write(b, 0, n);
        if (o.size() > MAX) throw new IOException("trop gros");
      }
      return o.toByteArray();
    } finally { in.close(); }
  }

  static Liste analyser(byte[] d) throws IOException {
    Liste l = new Liste();
    for (String s : new String(d, "UTF-8").split("\n")) {
      s = s.trim();
      if (s.startsWith("version ")) l.version = Integer.parseInt(s.substring(8).trim());
      else if (s.startsWith("apk ")) l.apk = Integer.parseInt(s.substring(4).trim());
      else if (s.matches("[0-9a-f]{64}  [A-Za-z0-9_][A-Za-z0-9._-]*")) l.fichiers.put(s.substring(66), s.substring(0, 64));
      else if (!s.isEmpty()) throw new IOException("ligne inconnue");
    }
    if (l.version < 1 || !l.fichiers.containsKey("index.html")) throw new IOException("liste incomplète");
    return l;
  }

  static String empreinte(byte[] d) throws IOException {
    try {
      StringBuilder s = new StringBuilder();
      for (byte b : MessageDigest.getInstance("SHA-256").digest(d)) s.append(String.format("%02x", b & 255));
      return s.toString();
    } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
  }

  private byte[] telecharger(String nom, String cle) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(base + nom + "?v=" + cle).openConnection();
    c.setConnectTimeout(12000);
    c.setReadTimeout(20000);
    c.setUseCaches(false);
    try {
      if (c.getResponseCode() != 200) throw new IOException("réponse " + c.getResponseCode());
      return lire(c.getInputStream());
    } finally { c.disconnect(); }
  }

  static boolean signee(byte[] d, byte[] signature) {
    try {
      java.security.Signature s = java.security.Signature.getInstance("SHA256withRSA");
      s.initVerify(java.security.KeyFactory.getInstance("RSA").generatePublic(new java.security.spec.X509EncodedKeySpec(android.util.Base64.decode(CLE_PUBLIQUE, android.util.Base64.DEFAULT))));
      s.update(d);
      return s.verify(android.util.Base64.decode(signature, android.util.Base64.DEFAULT));
    } catch (Exception e) { return false; }
  }

  Liste derniere() throws IOException {
    String t = String.valueOf(System.currentTimeMillis());
    byte[] d = telecharger("version.txt", t);
    if (!signee(d, telecharger("version.sig", t))) throw new IOException("signature refusée");
    return analyser(d);
  }

  File version(int n) { return new File(dossier, "v" + n); }

  /** Prépare la version n à partir de la version en place. Lève une erreur, sans rien changer, au moindre souci. */
  File installer(Liste l, Source enPlace) throws IOException {
    Map<String, String> avant = new LinkedHashMap<String, String>();
    try { avant = analyser(lire(enPlace.ouvrir("version.txt"))).fichiers; } catch (Exception e) { /* tout sera téléchargé */ }
    File tmp = new File(dossier, "tmp");
    effacer(tmp);
    if (!tmp.mkdirs()) throw new IOException("dossier");
    try {
      StringBuilder t = new StringBuilder("version " + l.version + "\napk " + l.apk + "\n");
      for (Map.Entry<String, String> f : l.fichiers.entrySet()) {
        byte[] d = null;
        if (f.getValue().equals(avant.get(f.getKey()))) {
          try { d = lire(enPlace.ouvrir(f.getKey())); if (!empreinte(d).equals(f.getValue())) d = null; } catch (IOException e) { d = null; }
        }
        if (d == null) d = telecharger(f.getKey(), f.getValue().substring(0, 12));
        if (!empreinte(d).equals(f.getValue())) throw new IOException("fichier différent : " + f.getKey());
        ecrire(new File(tmp, f.getKey()), d);
        t.append(f.getValue()).append("  ").append(f.getKey()).append('\n');
      }
      ecrire(new File(tmp, "version.txt"), t.toString().getBytes("UTF-8"));
      File fin = version(l.version);
      effacer(fin);
      if (!tmp.renameTo(fin)) throw new IOException("renommage");
      return fin;
    } finally { effacer(tmp); }
  }

  void nettoyer(int garder) {
    File[] l = dossier.listFiles();
    if (l != null) for (File f : l) if (!f.getName().equals("v" + garder)) effacer(f);
  }

  private static void ecrire(File f, byte[] d) throws IOException {
    FileOutputStream o = new FileOutputStream(f);
    try { o.write(d); o.getFD().sync(); } finally { o.close(); }
  }

  static void effacer(File f) {
    File[] l = f.listFiles();
    if (l != null) for (File x : l) effacer(x);
    f.delete();
  }
}
