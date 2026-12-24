#!/bin/bash
# Fabrique Croki.apk (Ubuntu : apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk).
# La clé de signature ne doit JAMAIS être mise dans ce dépôt : CLE=/chemin/croki.keystore MDP=... outils/apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."; R=$PWD; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
J=/usr/lib/android-sdk/platforms/android-23/android.jar
mkdir -p "$T"/{gen,cls,assets/web}
cp version.txt "$T/assets/web/"; tail -n +3 version.txt | while read -r _ n; do [ -n "$n" ] && cp "$n" "$T/assets/web/"; done
aapt package -f -m -J "$T/gen" -M android/AndroidManifest.xml -S android/res -I $J
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath $J -d "$T/cls" $(find android/src "$T/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/cls"
aapt package -f ${ESSAI:+--debug-mode} -M android/AndroidManifest.xml -S android/res -A "$T/assets" -I $J -0 arsc -F "$T/a.apk"
(cd "$T" && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$CLE" --ks-pass env:MDP --min-sdk-version 24 --out "${SORTIE:=$R/Croki.apk}" "$T/b.apk"
rm -f "$SORTIE.idsig"; ls -la "$SORTIE"
