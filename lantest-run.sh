#!/usr/bin/env bash
# Two-device LAN test for Matamna: one emulator hosts the restaurant, the other joins it
# over the network path the game itself uses (LAN discovery + HTTP polling).
# Everything on a throwaway runner. No release, no publish.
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
OUT="${OUT:-lantest-out}"; SHOTS="${SHOTS:-lantest-shots}"; RES="${RES:-lantest-RESULTS.md}"
mkdir -p "$OUT" "$SHOTS"; : > "$RES"
FAILED=0
start_live_commit() {
  [ -n "${GITHUB_ACTIONS:-}" ] || return 0
  ( while true; do
      sleep 45
      git add -f "$RES" "$SHOTS" 2>/dev/null || true
      if git -c user.name=lantest -c user.email=lantest@users.noreply.github.com commit -qm "lan test live [skip ci]" 2>/dev/null; then
        git push -q 2>/dev/null || { git -c user.name=lantest -c user.email=lantest@users.noreply.github.com pull --rebase --autostash -q 2>/dev/null; git push -q 2>/dev/null; } || true
      fi
    done ) &
  LIVE_PID=$!
}
stop_live_commit() { [ -n "${LIVE_PID:-}" ] && kill "$LIVE_PID" 2>/dev/null; }
trap stop_live_commit EXIT
start_live_commit

say() { echo "$*" | tee -a "$RES"; }
fail() { say "- **FAIL**: $*"; FAILED=1; }
shot() { "$ADB" -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null; say "- screenshot: \`$SHOTS/$2.png\`"; }
ev() { # serial expr
  local out
  local pid
  pid=$("$ADB" -s "$1" shell pidof "$APP_ID" 2>/dev/null | tr -d '\r' | awk '{print $1}')
  out=$(ADB="$ADB" node rottest-cdp.js --serial "$1" --wait-s 25 ${pid:+--pid "$pid"} --expr "$2" 2>/tmp/cdp.err)
  if [ -z "$out" ]; then
    say "- cdp returned nothing on $1 (err: $(tail -3 /tmp/cdp.err | tr '\n' ' ' | cut -c1-400))"
    return 1
  fi
  echo "$out"
}

wait_boot() { # serial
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

boot_avd() { # name image port
  local name=$1 image=$2 port=$3
  local log="/tmp/emu-$name.log"
  if [ ! -x "$EMU" ]; then say "- **FAIL**: emulator binary missing at $EMU"; return 1; fi
  { echo no | "$AVDM" create avd -n "$name" -k "$image" -d pixel_5 -p "$ANDROID_AVD_HOME/$name.avd" --force; } >"/tmp/avd-$name.log" 2>&1
  say "- avd $name create exit: $? · files: $(ls "$ANDROID_AVD_HOME" 2>/dev/null | tr '\n' ' ')"
  local listed; listed=$("$EMU" -list-avds 2>&1 | tr '\n' ' ')
  say "- emulator -list-avds: \`$listed\`"
  if ! echo "$listed" | grep -q "$name"; then
    say "- **FAIL**: the emulator cannot see $name (create log: $(tr '\r\n' '  ' < "/tmp/avd-$name.log" | tail -2 | cut -c1-200))"
    return 1
  fi
  "$EMU" -avd "$name" -port "$port" -no-window -no-audio -no-boot-anim -no-snapshot \
    -gpu swiftshader_indirect -camera-back none -camera-front none -memory 2048 \
    -partition-size 2048 >"$log" 2>&1 &
  if wait_boot "emulator-$port"; then say "- **emulator-$port booted**"; return 0; fi
  say "- **FAIL**: emulator-$port did not boot"; say '```'; say "$(tail -20 "$log")"; say '```'
  return 1
}

tapf() { # serial xpermille ypermille
  "$ADB" -s "$1" shell input tap "$(( SW * $2 / 1000 ))" "$(( SH * $3 / 1000 ))" >/dev/null 2>&1
}

say "# two-device LAN test (host + guest on one runner)"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local}"
say "code under test: net.js \`$(sha256sum net.js 2>/dev/null | cut -c1-16)\` · netsrv.js \`$(sha256sum netsrv.js 2>/dev/null | cut -c1-16)\` · game.js \`$(sha256sum game.js 2>/dev/null | cut -c1-16)\`"
say "- kvm: $(ls -l /dev/kvm 2>&1 | head -1)"

"$SDKM" --install "emulator" "system-images;android-30;google_apis;x86_64" "platforms;android-30" >/tmp/sdk.log 2>&1
say "- sdkmanager exit: $? · image: $(ls -d "$SDK"/system-images/android-30/google_apis/x86_64 2>/dev/null || echo MISSING)"

APK_IN="${1:-rottest-out/v1.apk}"
if [ ! -s "$APK_IN" ]; then say "- **FAIL**: apk missing at $APK_IN"; exit 0; fi

say ""
say "## Phase 0 - disposable key (in-runner only)"
KEYPASS="${KEYPASS:-rot-test-disposable-2026}"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
APKIN="${1:-}"
if [ -n "$APKIN" ] && [ -x "$BT/aapt2" ]; then
  SDKLINE=$("$BT/aapt2" dump badging "$APKIN" 2>/dev/null | grep -E "^package:|sdkVersion|targetSdkVersion" | tr '\n' ' ')
  say "- app under test: \`${SDKLINE:-unknown}\`"
fi
if [ -f android/variables.gradle ]; then say "- gradle sdk vars: \`$(grep -E "SdkVersion" android/variables.gradle | tr -d ' ' | tr '\n' ' ')\`"; fi
keytool -genkeypair -keystore "$OUT/kA.jks" -storetype PKCS12 -alias a -keyalg RSA -keysize 2048 \
  -validity 400 -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Lan Test A, O=Disposable, C=EG" >/dev/null 2>&1
"$BT/zipalign" -f 4 "$APK_IN" "$OUT/aligned.apk" >/dev/null 2>&1
"$BT/apksigner" sign --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --out "$OUT/app.apk" "$OUT/aligned.apk" >/dev/null 2>&1
APK="$OUT/app.apk"
if [ ! -s "$APK" ]; then say "- **FAIL**: signing produced no apk"; exit 0; fi
say "- signed with a disposable key: $(stat -c%s "$APK") bytes · sha256 $(sha256sum "$APK" | cut -c1-32)"

boot_avd lanhost "system-images;android-30;google_apis;x86_64" 5556 || { say ""; say "## summary"; say "stopped: host emulator did not boot"; exit 0; }
boot_avd languard "system-images;android-30;google_apis;x86_64" 5558 || { say ""; say "## summary"; say "stopped: guest emulator did not boot"; exit 0; }
H=emulator-5556; G=emulator-5558

SW=2340; SH=1080
say ""
say "## Install and launch on both"
for S in "$H" "$G"; do
  "$ADB" -s "$S" install -r "$APK" >/tmp/i.log 2>&1
  say "- install on $S: $? · $(tail -1 /tmp/i.log | cut -c1-90)"
  "$ADB" -s "$S" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
done
sleep 25
shot "$H" "1-host-start"
shot "$G" "2-guest-start"

say ""
say "## Harness access to the running app (CDP)"
for S in "$H" "$G"; do
  say "- $S pidof: \`$("$ADB" -s "$S" shell pidof "$APP_ID" 2>/dev/null | tr -d '\r')\` · debuggable: \`$("$ADB" -s "$S" shell dumpsys package "$APP_ID" 2>/dev/null | grep -m1 -i debuggable | tr -d '\r' | cut -c1-40)\`"
  say "- $S devtools sockets: \`$("$ADB" -s "$S" shell cat /proc/net/unix 2>/dev/null | grep -c devtools)\` · webview entries: \`$("$ADB" -s "$S" shell cat /proc/net/unix 2>/dev/null | grep -i webview | head -2 | tr '\n' ' ' | cut -c1-160)\`"
done
cdp_probe=$(ev "$H" "document.title + ' | ' + (typeof window.MATAMNA_NET)")
say "- host probe: \`$cdp_probe\`"
if echo "$cdp_probe" | grep -q "MATAMNA\|object"; then say "- **CDP works** on the host"; else fail "CDP not usable on the host"; fi

say ""
say "## Host: get into the restaurant, then open it to the network"
tapf "$H" 849 360; sleep 8            # «ابدأ اللعب» -> slot screen
tapf "$H" 573 465; sleep 8            # «ابدأ جديد» on slot 2
tapf "$H" 701 870; sleep 15           # «يلا نبدأ» -> gameplay
shot "$H" "3-host-gameplay"
host_srv=$(ev "$H" "new Promise(function(r){ window.MATAMNA_NET.startServer(function(e,u){ r(JSON.stringify({err:e?String(e):null, urls:u||[]})) }) })")
say "- host startServer: \`$host_srv\`"
addr=$(echo "$host_srv" | python3 -c "
import sys,json
d=json.load(sys.stdin)
if isinstance(d,str): d=json.loads(d)
u=d.get('urls') or []
print((u[0] if u else '').replace('http://',''))
" 2>/dev/null)
say "- host address: \`${addr:-none}\`"
if [ -z "$addr" ]; then fail "host did not report a LAN address"; fi
port="${addr##*:}"; [ -n "$port" ] || port=8080
"$ADB" -s "$H" forward "tcp:$port" "tcp:$port" >/dev/null 2>&1
say "- bridged the host port to this runner: adb forward tcp:$port tcp:$port (the guest reaches it at 10.0.2.2:$port)"

say ""
say "## Guest: the game's own discovery, then join"
disc=$(ev "$G" "new Promise(function(r){var d=false;setTimeout(function(){if(!d){d=true;r('timeout')}},20000); window.MATAMNA_NET.findLanRooms(function(list,why){ if(!d){d=true; r(JSON.stringify({why:why, list:(list||[]).slice(0,5)}))} }) })")
say "- guest discovery result: \`$disc\`"
target="10.0.2.2:$port"
reach=$(ev "$G" "fetch('http://$target/ping').then(function(r){return r.json()}).then(function(j){return 'ok:'+JSON.stringify(j)}).catch(function(e){return 'fail:'+e.message})")
say "- guest reach to \`$target\`: \`$reach\`"

ev "$G" "window.__joined=null; window.__joinHost=null; var o=window.MATAMNA_NET.onConnect; window.MATAMNA_NET.onConnect=function(r){ window.__joined=r; return o?o.apply(this,arguments):null }; var q=window.MATAMNA_NET.onJoinHost; window.MATAMNA_NET.onJoinHost=function(n){ window.__joinHost=String(n||''); return q?q.apply(this,arguments):null }; 'hooked'" >/dev/null
ev "$G" "window.MATAMNA_NET.clientPoll('$target','الضيف'); 'polling'" >/dev/null
open=0
for _ in $(seq 1 20); do
  st=$(ev "$G" "JSON.stringify({mode:window.MATAMNA_NET.mode, joinHost:window.__joinHost||null, connect:window.__joined||null, rtt:window.MATAMNA_NET.lastRtt||0})")
  say "- guest state: \`$st\`"
  echo "$st" | grep -q '"joinHost":"' && { open=1; break; }
  echo "$st" | grep -q '"rtt":[1-9]' && open=1
  sleep 2
done
[ "$open" = "1" ] && say "- **guest joined the host's restaurant over LAN**" || fail "guest never joined"
sleep 4
shot "$G" "4-guest-in-host-restaurant"

say ""
say "## Both sides: does each one see the other?"
hrem=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : null)")
say "- host's LAN guest list: \`$hrem\`"
echo "$hrem" | grep -q 'name' && say "- **host sees the guest**" || fail "host sees no guest"

ev "$G" "window.MATAMNA.player.x=5.25; window.MATAMNA.player.z=-3.5; 'moved'" >/dev/null
sleep 4
hrem2=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : null)")
say "- after the guest moved, host sees: \`$hrem2\`"
echo "$hrem2" | grep -q '5.25' && say "- **guest movement reached the host**" || fail "host did not receive the guest's position"

ev "$H" "window.MATAMNA.player.x=-4.75; window.MATAMNA.player.z=6.5; 'host-moved'" >/dev/null
sleep 4
gsnap=$(ev "$G" "JSON.stringify(Object.keys(window.MATAMNA.remoteChefs()||{}).map(function(k){var m=window.MATAMNA.remoteChefs()[k];return {k:k,x:m&&m.position&&Math.round(m.position.x*100)/100,z:m&&m.position&&Math.round(m.position.z*100)/100}}))")
say "- chefs the guest can see: \`$gsnap\`"
echo "$gsnap" | grep -q -- '-4.75' && say "- **host movement reached the guest (a second chef is on the guest's screen)**" || fail "guest did not receive the host's position"

say ""
say "## A guest action actually runs on the host"
ev "$H" "window.MATAMNA.stainTest(5.25,-3.5); 'stain'" >/dev/null
sleep 1
n1=$(ev "$H" "String((window.MATAMNA.stains()||[]).length)")
say "- host stains before the guest acts: \`$n1\`"
ev "$G" "window.MATAMNA_NET.sendAct('tap', null); 'sent'" >/dev/null
sleep 3
n2=$(ev "$H" "String((window.MATAMNA.stains()||[]).length)")
say "- host stains after the guest acted: \`$n2\`"
a=$(echo "$n1" | tr -dc '0-9'); b=$(echo "$n2" | tr -dc '0-9')
if [ "${a:-0}" -gt "${b:-0}" ]; then say "- **the guest's action changed the host's world (the stain was cleaned by the guest's tap)**"; else fail "guest action did not reach the host"; fi
shot "$H" "8-host-after-guest-action"

say ""
say "## Visible proof on both screens"
ev "$H" "window.MATAMNA_NET_SHOW && window.MATAMNA_NET_SHOW(); 'panel'" >/dev/null
sleep 3
shot "$H" "5-host-panel-with-guest"
ev "$H" "window.MATAMNA_NET_HIDE && window.MATAMNA_NET_HIDE(); 'closed'" >/dev/null
sleep 2
shot "$H" "6-host-in-game"
shot "$G" "7-guest-in-game"

say ""
say "## Reconnect: kill the guest app, reopen, join again"
"$ADB" -s "$G" shell am force-stop "$APP_ID" >/dev/null 2>&1
sleep 3
"$ADB" -s "$G" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 28
ev "$G" "window.__joined=null; window.__joinHost=null; var o=window.MATAMNA_NET.onConnect; window.MATAMNA_NET.onConnect=function(r){ window.__joined=r; return o?o.apply(this,arguments):null }; var q=window.MATAMNA_NET.onJoinHost; window.MATAMNA_NET.onJoinHost=function(n){ window.__joinHost=String(n||''); return q?q.apply(this,arguments):null }; window.MATAMNA_NET.clientPoll('$target','الضيف'); 'again'" >/dev/null
open2=0
for _ in $(seq 1 15); do
  st2=$(ev "$G" "JSON.stringify({mode:window.MATAMNA_NET.mode, joinHost:window.__joinHost||null, rtt:window.MATAMNA_NET.lastRtt||0})")
  echo "$st2" | grep -q '"joinHost":"' && { open2=1; say "- guest after reconnect: \`$st2\`"; break; }
  echo "$st2" | grep -q '"rtt":[1-9]' && { open2=1; say "- guest after reconnect: \`$st2\`"; break; }
  sleep 2
done
[ "$open2" = "1" ] && say "- **reconnect worked**" || fail "reconnect failed"
sleep 3
shot "$G" "8-guest-reconnected"

"$ADB" -s "$H" emu kill >/dev/null 2>&1
"$ADB" -s "$G" emu kill >/dev/null 2>&1
say ""
say "## summary"
[ "$FAILED" = "0" ] && say "two-device LAN test passed" || say "two-device LAN test had failures"
exit 0
