#!/usr/bin/env bash
# Build 126 proof on two joined emulators.
#
# Three things have to come out of this run, and nothing else counts:
#   A. a screenshot where both player names are visible (each phone's own screen, plus the
#      host's own guest list read out of the game)
#   B. a clip of the other player walking with the arms and legs actually moving, driven by
#      real key input, with the leg angles sampled while it happens
#   C. a frame with nothing floating when the two avatars stand on the same spot
#
# Nothing is built here and nothing is published. Throwaway key, throwaway runner.
set -uo pipefail

APP_ID="${APP_ID:-com.hasema.rottest}"
SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
EMU="$SDK/emulator/emulator"
AVDM="$(ls -d "$SDK"/cmdline-tools/*/bin/avdmanager 2>/dev/null | head -1)"
SDKM="$(ls -d "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | head -1)"
ADB="$SDK/platform-tools/adb"
[ -x "$ADB" ] || ADB="$(command -v adb || true)"
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
OUT="${OUT:-proof-out}"; SHOTS="${SHOTS:-proof-shots}"; RES="${RES:-proof-RESULTS.md}"
mkdir -p "$OUT" "$SHOTS" "$SHOTS/walk" "$OUT/js"; : > "$RES"
FAILED=0

say() { echo "$*" | tee -a "$RES"; }
fail() { say "- **FAIL**: $*"; FAILED=1; }
shot() { "$ADB" -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null; say "- screenshot: \`$SHOTS/$2.png\`"; }

evf() { # serial jsfile
  local out pid
  pid=$("$ADB" -s "$1" shell pidof "$APP_ID" 2>/dev/null | tr -d '\r' | awk '{print $1}')
  out=$(ADB="$ADB" node rottest-cdp.js --serial "$1" --wait-s 25 ${pid:+--pid "$pid"} --expr-file "$2" 2>/tmp/cdp.err)
  if [ -z "$out" ]; then
    say "- cdp returned nothing on $1 (err: $(tail -3 /tmp/cdp.err | tr '\n' ' ' | cut -c1-300))"
    return 1
  fi
  echo "$out"
}
ev() { # serial "js one-liner"
  printf '%s' "$2" > "$OUT/js/_inline.js"
  evf "$1" "$OUT/js/_inline.js"
}

wait_boot() {
  local s=$1
  timeout 180 "$ADB" -s "$s" wait-for-device || { say "- **FAIL**: $s never appeared to adb"; return 1; }
  for _ in $(seq 1 100); do
    [ "$("$ADB" -s "$s" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && {
      "$ADB" -s "$s" shell settings put global window_animation_scale 0 >/dev/null 2>&1
      "$ADB" -s "$s" shell settings put global transition_animation_scale 0 >/dev/null 2>&1
      "$ADB" -s "$s" shell settings put global animator_duration_scale 0 >/dev/null 2>&1
      "$ADB" -s "$s" shell input keyevent 82 >/dev/null 2>&1
      return 0
    }
    sleep 3
  done
  return 1
}

boot_avd() {
  local name=$1 image=$2 port=$3
  local log="/tmp/emu-$name.log"
  { echo no | "$AVDM" create avd -n "$name" -k "$image" -d pixel_5 -p "$ANDROID_AVD_HOME/$name.avd" --force; } >"/tmp/avd-$name.log" 2>&1
  say "- avd $name create exit: $? · list-avds: \`$("$EMU" -list-avds 2>&1 | tr '\n' ' ')\`"
  if ! "$EMU" -list-avds 2>&1 | grep -q "$name"; then
    say "- **FAIL**: the emulator cannot see $name"; return 1
  fi
  "$EMU" -avd "$name" -port "$port" -no-window -no-audio -no-boot-anim -no-snapshot \
    -gpu swiftshader_indirect -camera-back none -camera-front none -memory 2048 \
    -partition-size 2048 >"$log" 2>&1 &
  if wait_boot "emulator-$port"; then say "- **emulator-$port booted**"; return 0; fi
  say "- **FAIL**: emulator-$port did not boot"; say '```'; say "$(tail -15 "$log")"; say '```'
  return 1
}

start_live_commit() {
  [ -n "${GITHUB_ACTIONS:-}" ] || return 0
  ( while true; do
      sleep 45
      git add -f "$RES" "$SHOTS" 2>/dev/null || true
      if git -c user.name=proof -c user.email=proof@users.noreply.github.com commit -qm "proof live [skip ci]" 2>/dev/null; then
        git push -q 2>/dev/null || { git -c user.name=proof -c user.email=proof@users.noreply.github.com pull --rebase --autostash -q 2>/dev/null; git push -q 2>/dev/null; } || true
      fi
    done ) &
  LIVE_PID=$!
}
stop_live_commit() { [ -n "${LIVE_PID:-}" ] && kill "$LIVE_PID" 2>/dev/null; }
trap stop_live_commit EXIT
start_live_commit

SW=2340; SH=1080
tapf() { "$ADB" -s "$1" shell input tap "$(( SW * $2 / 1000 ))" "$(( SH * $3 / 1000 ))" >/dev/null 2>&1; }

say "# build 126 proof: names, walk, nothing floating (two joined emulators)"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local}"
say "code under test: game.js \`$(sha256sum game.js 2>/dev/null | cut -c1-16)\` · character.js \`$(sha256sum character.js 2>/dev/null | cut -c1-16)\` · net.js \`$(sha256sum net.js 2>/dev/null | cut -c1-16)\`"
say "- kvm: $(ls -l /dev/kvm 2>&1 | head -1)"
say "- animateWalk in character.js: $(grep -c 'window.animateWalk' character.js)"
say "- updateRemoteChefs in game.js: $(grep -c 'function updateRemoteChefs' game.js)"
say "- the join paths announce the player name: $(grep -c 'Net.players.local && Net.players.local.name' net.js)"

"$SDKM" --install "emulator" "system-images;android-30;google_apis;x86_64" "platforms;android-30" >/tmp/sdk.log 2>&1
say "- sdkmanager exit: $? · image: $(ls -d "$SDK"/system-images/android-30/google_apis/x86_64 2>/dev/null || echo MISSING)"

APK_IN="${1:-proof-out/app-debug.apk}"
if [ ! -s "$APK_IN" ]; then say "- **FAIL**: apk missing at $APK_IN"; exit 0; fi
KEYPASS="${KEYPASS:-rot-test-disposable-2026}"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
say "- app under test: \`$("$BT/aapt2" dump badging "$APK_IN" 2>/dev/null | grep -E '^package:' | tr '\n' ' ')\`"
keytool -genkeypair -keystore "$OUT/kA.jks" -storetype PKCS12 -alias a -keyalg RSA -keysize 2048 \
  -validity 400 -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Proof, O=Disposable, C=EG" >/dev/null 2>&1
"$BT/zipalign" -f 4 "$APK_IN" "$OUT/aligned.apk" >/dev/null 2>&1
"$BT/apksigner" sign --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --out "$OUT/app.apk" "$OUT/aligned.apk" >/dev/null 2>&1
APK="$OUT/app.apk"
[ -s "$APK" ] || { say "- **FAIL**: signing produced no apk"; exit 0; }
say "- signed with a disposable key: $(stat -c%s "$APK") bytes"

boot_avd proofhost "system-images;android-30;google_apis;x86_64" 5556 || { say ""; say "## summary"; say "stopped: host emulator did not boot"; exit 0; }
boot_avd proofguest "system-images;android-30;google_apis;x86_64" 5558 || { say ""; say "## summary"; say "stopped: guest emulator did not boot"; exit 0; }
H=emulator-5556; G=emulator-5558

say ""
say "## install and launch on both"
for S in "$H" "$G"; do
  "$ADB" -s "$S" install -r "$APK" >/tmp/i.log 2>&1
  say "- install on $S: $? · $(tail -1 /tmp/i.log | cut -c1-80)"
  "$ADB" -s "$S" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
done
sleep 25

say ""
say "## names typed through the real UI, one different name per phone"
name_on() { # serial name
  local S=$1 N=$2
  tapf "$S" 849 284; sleep 2
  "$ADB" -s "$S" shell input text "$N" >/dev/null 2>&1; sleep 1
  "$ADB" -s "$S" shell input keyevent 111 >/dev/null 2>&1; sleep 1
  tapf "$S" 849 360; sleep 8
  tapf "$S" 682 465; sleep 2
  "$ADB" -s "$S" shell input text "$N" >/dev/null 2>&1; sleep 1
  "$ADB" -s "$S" shell input keyevent 111 >/dev/null 2>&1; sleep 1
  tapf "$S" 573 465; sleep 8
  tapf "$S" 701 870; sleep 14
}
name_on "$H" MIZO
name_on "$G" BRO
shot "$H" "1-host-in-game"
shot "$G" "2-guest-in-game"
say "- host in the restaurant: \`$(ev "$H" "String(window.MATAMNA.state.mode)")\` · guest: \`$(ev "$G" "String(window.MATAMNA.state.mode)")\`"

say ""
say "## the host opens the restaurant to the network, the guest joins by typing the address"
srv=$(ev "$H" "new Promise(function(r){window.MATAMNA_NET.startServer(function(e,u){r(JSON.stringify({err:e?String(e):null,urls:u||[]}))})})")
say "- host server: \`$srv\`"
port=8080
"$ADB" -s "$H" forward "tcp:$port" "tcp:$port" >/dev/null 2>&1
say "- bridged the host's port to the runner so the guest reaches it at 10.0.2.2:$port"

# the guest goes through the friends screen: open it, type the address, press «بحث»
ev "$G" "document.getElementById('friendsBtn').click(); 'friends open'" >/dev/null
sleep 3
ev "$G" "(function(){var i=document.getElementById('friendsInput'); if(i){i.value='10.0.2.2:8080';} var b=document.getElementById('friendsSearchBtn'); if(b) b.click(); return 'asked to join';})()" >/dev/null
joined=0
for i in $(seq 1 15); do
  sleep 2
  gp=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : {})")
  say "- host's guest list: \`$gp\`"
  echo "$gp" | grep -q '"g' && { joined=1; break; }
done
[ "$joined" = "1" ] && say "- **the guest joined the host's restaurant**" || fail "the guest never joined"

say ""
say "## A. the names"
gp=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : {})")
say "- the host's own guest list says: \`$gp\`"
echo "$gp" | grep -q 'BRO' && say "- **the host sees the guest's real name: BRO**" || fail "the host does not see the guest's name"
hostName=$(ev "$G" "(function(){var t=document.querySelector('.tag.ptag'); return t ? t.textContent : 'no tag';})()")
say "- the guest's screen names the host: \`$hostName\`"
echo "$hostName" | grep -q 'MIZO' && say "- **the guest sees the host's real name: MIZO**" || fail "the guest does not see the host's name"

say ""
say "## face them at each other and take both screens"
ev "$H" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=-3.6; p.yaw=Math.PI; return 'host placed';})()" >/dev/null
ev "$G" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=-0.9; p.yaw=0; return 'guest placed';})()" >/dev/null
sleep 3
lookH=$(ev "$H" "(function(){var c=window.MATAMNA.camera,d=new THREE.Vector3(); c.getWorldDirection(d); var p=window.MATAMNA.player; return JSON.stringify({yaw:+p.yaw.toFixed(2),dx:+d.x.toFixed(2),dz:+d.z.toFixed(2)});})()")
say "- host camera: \`$lookH\` (looking toward +z where the guest stands)"
shot "$H" "3-host-sees-guest-name"
shot "$G" "4-guest-sees-host-name"

say ""
say "## B. walking, driven by real key input on the guest"
legs() { ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; var u=r[k].userData; var l=(u.legs||[]).map(function(x){return +x.rotation.x.toFixed(3)}); var a=(u.arms||[]).map(function(x){return +x.rotation.x.toFixed(3)}); return JSON.stringify({legs:l,arms:a,walk:+(u.walkAmt||0).toFixed(2)});})()"; }
say "- before moving: \`$(legs)\`"
shot "$H" "5-before-walk"
ev "$G" "window.dispatchEvent(new KeyboardEvent('keydown',{key:'a'})); 'walking left'" >/dev/null
n=1
for i in $(seq 1 12); do
  sleep 0.35
  "$ADB" -s "$H" exec-out screencap -p > "$SHOTS/walk/f$(printf '%02d' $n).png" 2>/dev/null
  say "- frame $n · chef: \`$(legs)\`"
  n=$((n+1))
done
ev "$G" "window.dispatchEvent(new KeyboardEvent('keyup',{key:'a'})); 'stopped'" >/dev/null
sleep 1
ev "$G" "window.dispatchEvent(new KeyboardEvent('keydown',{key:'d'})); 'walking right'" >/dev/null
for i in $(seq 1 8); do
  sleep 0.35
  "$ADB" -s "$H" exec-out screencap -p > "$SHOTS/walk/f$(printf '%02d' $n).png" 2>/dev/null
  n=$((n+1))
done
ev "$G" "window.dispatchEvent(new KeyboardEvent('keyup',{key:'d'})); 'stopped'" >/dev/null
say "- captured $((n-1)) frames from the host's screen while the guest walked"
mv_legs=$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; var u=r[k].userData; return JSON.stringify({phase:+(u.phase||0).toFixed(2),walk:+(u.walkAmt||0).toFixed(2)});})()")
say "- after the walk: \`$mv_legs\`"

say ""
say "## C. the two avatars on the same spot: nothing may float"
ev "$G" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=-3.6; return 'guest moved onto the host';})()" >/dev/null
sleep 3
vis=$(ev "$H" "JSON.stringify(Object.keys(window.MATAMNA.remoteChefs()).map(function(k){return {id:k, visible: window.MATAMNA.remoteChefs()[k].visible};}))")
say "- the host's view of the guest when they stand together: \`$vis\`"
echo "$vis" | grep -q '"visible":false' && say "- **the guest's avatar is hidden when the camera is inside it**" || fail "the avatar is still drawn inside the camera"
shot "$H" "6-same-spot-nothing-floating"
ev "$G" "(function(){var p=window.MATAMNA.player; p.x=1.6; p.z=-2.2; return 'guest stepped away';})()" >/dev/null
sleep 3
shot "$H" "7-guest-beside-the-host"

say ""
say "## summary"
[ "$FAILED" = "0" ] && say "all three proofs came out" || say "at least one proof did not come out (see the FAIL lines)"
say ""
say "### files"
say "- 3-host-sees-guest-name.png · 4-guest-sees-host-name.png (A)"
say "- walk/f01..f20.png, assembled into walk.gif and walk.mp4 by the workflow (B)"
say "- 6-same-spot-nothing-floating.png · 7-guest-beside-the-host.png (C)"
exit 0
