#!/usr/bin/env bash
# Compile Jase avec les outils libres d'Ubuntu. Ni Android Studio, ni Gradle.
#   sudo apt install default-jdk-headless aapt apksigner zipalign dalvik-exchange libandroid-23-java
set -euo pipefail; cd "$(dirname "$0")"
SDK=/usr/lib/android-sdk/platforms/android-23/android.jar; B=build/apk
VERSION=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml); APK=jase-$VERSION.apk
# Ta clé de signature : garde-la, publie-la jamais. Sans elle, une mise à jour s'installe pas par-dessus.
CLE=${CLE:-cle/jase.jks}
# Le mot de passe n'est jamais écrit ici : donne-le avec CLE_MDP=... ou tape-le quand c'est demandé.
if [ -z "${CLE_MDP:-}" ]; then
  if [ -t 0 ]; then read -rsp "Mot de passe de la clé : " CLE_MDP; echo
  else CLE_MDP=$(head -c 18 /dev/urandom | base64); fi   # sans clavier (GitHub) : clé jetable
fi; export CLE_MDP
if [ ! -f "$CLE" ]; then mkdir -p "$(dirname "$CLE")"
  keytool -genkeypair -keystore "$CLE" -alias jase -keyalg RSA -keysize 3072 -validity 18250 \
    -storepass "$CLE_MDP" -keypass "$CLE_MDP" -dname "CN=Atelier DIY Dez"; fi
rm -rf $B; mkdir -p $B/{gen,classes}
aapt package -f -0 arsc -M AndroidManifest.xml -S res -A assets -I $SDK -J $B/gen -F $B/brut.apk --min-sdk-version 26 --target-sdk-version 34
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath $SDK -Xlint:-options -d $B/classes $(find src $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=$B/classes.dex $B/classes
(cd $B && aapt add -k brut.apk classes.dex >/dev/null)
zipalign -f -p 4 $B/brut.apk $B/aligne.apk
apksigner sign --ks "$CLE" --ks-pass env:CLE_MDP --out "$APK" $B/aligne.apk; rm -f "$APK.idsig"
echo "Prêt : $APK"
