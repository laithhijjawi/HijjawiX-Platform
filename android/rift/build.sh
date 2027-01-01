#!/bin/bash
set -eu
# From repository root, with SDK pointing to platform/build-tools and ECJ.
S=${SDK:-sdk}
B=$S/android-16
J=$S/android-36/android.jar
mkdir -p build/{res/drawable,classes,assets} public/downloads
unzip -p public/downloads/RIFT-3.0.apk res/drawable/icon.png >build/res/drawable/icon.png
cp public/rift/{guide.mp4,index.html,g1.js,voice.js,squad.js,qr.js,scan.js,jsqr.js,jsqr-LICENSE.txt} build/assets/
sed -i "s@if(!navigator.share)return .*@location.href='rift://share?room='+encodeURIComponent(new URL(inviteURL).searchParams.get('room'));return@" build/assets/squad.js
$B/aapt2 compile --dir build/res -o build/resources.zip
$B/aapt2 link -o build/base.apk -I "$J" --manifest android/rift/AndroidManifest.xml -A build/assets build/resources.zip
java -jar "$S/ecj.jar" -8 -warn:none -bootclasspath "$J" -d build/classes android/rift/Main.java
java -cp "$B/lib/d8.jar" com.android.tools.r8.D8 --min-api 24 --lib "$J" --output build build/classes/com/hijjawix/rift/*.class
zip -qj build/base.apk build/classes.dex
$B/zipalign -f 4 build/base.apk build/aligned.apk
out=public/downloads/RIFT-4.5.apk
java -jar "$B/lib/apksigner.jar" sign --ks private/rift.p12 --ks-pass file:private/pass --out "$out" build/aligned.apk
java -jar "$B/lib/apksigner.jar" verify --verbose --print-certs "$out"
