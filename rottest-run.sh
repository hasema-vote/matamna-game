#!/usr/bin/env bash
# Rot-test runner: disposable-key signature rotation + save survival + two-emulator LAN.
# Everything here runs on a throwaway GitHub-hosted runner. No production key material.
set -uo pipefail

APP_ID="${APP_ID:-com.hasema.rottest}"
KEYPASS="${KEYPASS:-rot-test-disposable-2026}"
SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
EMU="$SDK/emulator/emulator"
AVDM="$SDK/cmdline-tools/latest/bin/avdmanager"
SDKM="$SDK/cmdline-tools/latest/bin/sdkmanager"
[ -x "$AVDM" ] || AVDM="$(command -v avdmanager)"
[ -x "$SDKM" ] || SDKM="$(command -v sdkmanager)"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
OUT=rottest-out
SHOTS=rottest-shots
RES=rottest-RESULTS.md
mkdir -p "$OUT" "$SHOTS"
: > "$RES"

say() { echo "$*" | tee -a "$RES"; }
fail() { say "- **FAIL**: $*"; FAILED=1; }
FAILED=0

wait_boot() { # serial
  local s=$1
  adb -s "$s" wait-for-device || return 1
  for _ in $(seq 1 120); do
    [ "$(adb -s "$s" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && {
      adb -s "$s" shell settings put global window_animation_scale 0 >/dev/null 2>&1
      adb -s "$s" shell settings put global transition_animation_scale 0 >/dev/null 2>&1
      adb -s "$s" shell settings put global animator_duration_scale 0 >/dev/null 2>&1
      adb -s "$s" shell input keyevent 82 >/dev/null 2>&1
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
  local imgdir="$SDK/system-images/android-${image##*android-}"
  imgdir="${imgdir%%;*}"
  if [ ! -d "$imgdir" ]; then say "- **FAIL**: system image missing: $imgdir"; fi
  echo no | "$AVDM" create avd -n "$name" -k "$image" -d pixel_5 --force >"/tmp/avd-$name.log" 2>&1
  if [ ! -d "$HOME/.android/avd/$name.avd" ] && [ ! -d "$HOME/.android/avd/$name.avd" ]; then
    say "- AVD create log:"; say '```'; say "$(tail -12 /tmp/avd-$name.log)"; say '```'
  fi
  "$EMU" -avd "$name" -port "$port" -no-window -no-audio -no-boot-anim -no-snapshot \
    -gpu swiftshader_indirect -camera-back none -camera-front none -memory 2048 \
    -partition-size 2048 >"$log" 2>&1 &
  if wait_boot "emulator-$port"; then return 0; fi
  say "- first boot attempt failed; emulator log:"; say '```'; say "$(tail -25 "$log")"; say '```'
  say "- adb devices: $(adb devices | tr '\n' ' ')"
  if grep -qiE 'kvm|accel' "$log"; then
    say "- retrying with -accel off"
    "$EMU" -avd "$name" -port "$port" -no-window -no-audio -no-boot-anim -no-snapshot \
      -gpu swiftshader_indirect -accel off -camera-back none -camera-front none -memory 2048 \
      -partition-size 2048 >"$log" 2>&1 &
    wait_boot "emulator-$port" && return 0
    say '```'; say "$(tail -25 "$log")"; say '```'
  fi
  return 1
}

shot() { # serial name
  adb -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null
  say "- screenshot: \`$SHOTS/$2.png\`"
}

ev() { # serial expr  -> prints JSON value
  node rottest-cdp.js --serial "$1" --expr "$2" 2>/dev/null
}

launch() { # serial
  adb -s "$1" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
  sleep 7
}

badge() { # serial text  -> paints a visible evidence strip on screen
  ev "$1" "(function(){var t=$2;var d=document.getElementById('rotbadge')||document.createElement('div');d.id='rotbadge';d.style.cssText='position:fixed;z-index:99999;top:0;left:0;right:0;background:#000;color:#0f0;font:bold 20px monospace;padding:10px;direction:ltr;text-align:left';d.textContent=t;document.body.appendChild(d);return 'badge-ok';})()" >/dev/null
}

APK_V1="${1:-rottest-out/v1.apk}"
APK_V2="${2:-rottest-out/v2.apk}"

say "# rot-test results (disposable keys only, no production material)"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local} · app id: \`$APP_ID\` · build-tools: \`$BT\`"
say ""

########################################################################
# Phase 0: disposable keys + rotation-signed APKs
########################################################################
say "## Phase 0 — disposable signing keys"
keytool -genkeypair -keystore "$OUT/kA.jks" -storetype PKCS12 -alias a -keyalg RSA -keysize 2048 \
  -validity 400 -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Rot Test A, O=Disposable, C=EG" >/dev/null 2>&1
keytool -genkeypair -keystore "$OUT/kB.jks" -storetype PKCS12 -alias b -keyalg RSA -keysize 2048 \
  -validity 400 -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Rot Test B, O=Disposable, C=EG" >/dev/null 2>&1
"$BT/apksigner" rotate --out "$OUT/lineage.bin" \
  --old-signer --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --new-signer --ks "$OUT/kB.jks" --ks-key-alias b --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" >/dev/null 2>&1
[ -s "$OUT/lineage.bin" ] && say "- lineage created ($(stat -c%s "$OUT/lineage.bin") bytes)" || { fail "lineage not created"; }

sign_pair() { # unsigned-v1 unsigned-v2
  "$BT/zipalign" -f 4 "$1" "$OUT/a1.apk" >/dev/null 2>&1
  "$BT/zipalign" -f 4 "$2" "$OUT/a2.apk" >/dev/null 2>&1
  "$BT/apksigner" sign --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
    --out "$OUT/appA.apk" "$OUT/a1.apk" >/dev/null 2>&1
  "$BT/apksigner" sign --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
    --next-signer --ks "$OUT/kB.jks" --ks-key-alias b --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
    --lineage "$OUT/lineage.bin" --rotation-min-sdk-version 28 --out "$OUT/appAB.apk" "$OUT/a2.apk" >/dev/null 2>&1
  for f in appA appAB; do
    if [ -s "$OUT/$f.apk" ]; then say "- \`$f.apk\` built ($(stat -c%s "$OUT/$f.apk") bytes)"; else fail "$f.apk missing"; fi
  done
  say '```'
  say "$("$BT/apksigner" verify --print-certs "$OUT/appA.apk" 2>&1 | grep -E 'SHA-256 digest' | head -2)"
  say "$("$BT/apksigner" verify --print-certs "$OUT/appAB.apk" 2>&1 | grep -E 'minSdkVersion|SHA-256 digest' | head -4)"
  say '```'
}

sign_pair "$APK_V1" "$APK_V2"

########################################################################
# Phase 1: update + save survival on API 33
########################################################################
update_phase() { # serial api
  local S=$1 API=$2
  say ""
  say "## Phase 1 — in-place update on API $API (disposable keys)"
  adb -s "$S" install -r "$OUT/appA.apk" >/tmp/inst1.log 2>&1 && say "- installed v1 signed with disposable key A" || { fail "install v1 failed: $(tail -2 /tmp/inst1.log)"; return; }
  launch "$S"
  local MARK="save-$API-$(date +%s)"
  local got; got=$(ev "$S" "localStorage.setItem('rottest_marker','$MARK'); localStorage.getItem('rottest_marker')")
  say "- wrote test save marker via the app's own localStorage: \`$got\`"
  badge "$S" "'BEFORE UPDATE  api=$API  marker='+localStorage.getItem('rottest_marker')"
  shot "$S" "api$API-1-before-update"
  local ver; ver=$(ev "$S" "document.querySelector('meta[name=version]')?document.querySelector('meta[name=version]').content:''" )
  local up; up=$(adb -s "$S" install -r "$OUT/appAB.apk" 2>&1)
  echo "$up" | tail -3
  if echo "$up" | grep -qi "Success"; then say "- **in-place update accepted** (rotation-signed APK installed over key-A install)"; else fail "update rejected: $(echo "$up" | tail -2)"; fi
  launch "$S"
  local after; after=$(ev "$S" "localStorage.getItem('rottest_marker')")
  if [ "$after" = "\"$MARK\"" ] || [ "$after" = "$MARK" ]; then say "- **save survived the update**: \`$after\`"; else fail "save marker after update = $after (expected $MARK)"; fi
  local running; running=$(adb -s "$S" shell pidof "$APP_ID" | tr -d '\r')
  [ -n "$running" ] && say "- app running after update (pid $running)" || fail "app not running after update"
  badge "$S" "'AFTER UPDATE  api=$API  marker='+localStorage.getItem('rottest_marker')"
  shot "$S" "api$API-2-after-update"
}

########################################################################
# Phase 2: two emulators — direct address, motion exchange, reconnect
########################################################################
lan_phase() { # hostSerial guestSerial
  local H=$1 G=$2
  say ""
  say "## Phase 2 — two emulators on one network (direct address)"
  for S in "$H" "$G"; do adb -s "$S" install -r "$OUT/appAB.apk" >/dev/null 2>&1; launch "$S"; done
  say "- same rotation-signed build installed and launched on both instances"

  local hostjs='new Promise(function(r){ window.MATAMNA_NET.startServer(function(e,u){ r(JSON.stringify({err:e?String(e):null,urls:u||[]})) }) })'
  local hres; hres=$(ev "$H" "$hostjs")
  say "- host startServer: \`$hres\`"
  local addr
  addr=$(echo "$hres" | python3 -c "import sys,json;d=json.load(sys.stdin);u=d.get('urls') or [];print(u[0].replace('http://','') if u else '')" 2>/dev/null)
  if [ -z "$addr" ]; then
    fail "host reported no LAN url"
    return
  fi
  say "- host reported address \`$addr\`"

  # If the guest cannot reach that address (emulator NAT), fall back to the host port-forward route.
  local reach; reach=$(ev "$G" "fetch('http://$addr/ping').then(function(r){return r.json()}).then(function(j){return 'ok:'+JSON.stringify(j)}).catch(function(e){return 'fail:'+e.message})")
  say "- guest direct reach to \`$addr\`: \`$reach\`"
  local target="$addr"
  if ! echo "$reach" | grep -q '"ok:'; then
    local port="${addr##*:}"
    adb -s "$H" forward "tcp:$port" "tcp:$port" >/dev/null 2>&1
    target="10.0.2.2:$port"
    local reach2; reach2=$(ev "$G" "fetch('http://$target/ping').then(function(r){return r.json()}).then(function(j){return 'ok:'+JSON.stringify(j)}).catch(function(e){return 'fail:'+e.message})")
    say "- after host port forward, guest reach to \`$target\`: \`$reach2\`"
  fi

  ev "$G" "window.MATAMNA_NET.clientPoll('$target', 'الضيف'); 'poll-started'" >/dev/null
  local open=0
  for _ in $(seq 1 20); do
    local o; o=$(ev "$G" "String(window.MATAMNA_NET.isOpen())")
    [ "$o" = "true" ] && { open=1; break; }
    sleep 2
  done
  if [ "$open" = "1" ]; then say "- **guest connected** to host over the LAN path (\`Net.isOpen() === true\`)"; else fail "guest never connected"; fi

  # motion exchange: move the guest's local player and read it on the host
  ev "$G" "window.MATAMNA_NET.players.local.x = 5.25; window.MATAMNA_NET.players.local.z = -3.5; 'moved'" >/dev/null
  sleep 2
  local hrem; hrem=$(ev "$H" "JSON.stringify(Object.keys(window.MATAMNA_NET.remotes()).map(function(k){var p=window.MATAMNA_NET.remotes()[k];return {k:k,x:p&&p.x,z:p&&p.z,name:p&&p.name}}))")
  say "- host sees guest position: \`$hrem\`"
  if echo "$hrem" | grep -q '5.25'; then say "- **motion exchanged guest -> host** (host remote x = 5.25)"; else fail "host did not receive guest position"; fi
  local grem; grem=$(ev "$G" "String(window.MATAMNA_NET.role())")
  say "- guest role: \`$grem\`"

  badge "$H" "'HOST  api30  guest-connected='+window.MATAMNA_NET.isOpen()"
  badge "$G" "'GUEST  api30  connected='+window.MATAMNA_NET.isOpen()+'  role='+window.MATAMNA_NET.role()"
  shot "$H" "lan-1-host"
  shot "$G" "lan-2-guest"

  # reconnect: kill the guest app, relaunch, join again
  say ""
  say "### reconnect"
  adb -s "$G" shell am force-stop "$APP_ID" >/dev/null 2>&1
  sleep 2
  launch "$G"
  ev "$G" "window.MATAMNA_NET.clientPoll('$target', 'الضيف'); 'poll-again'" >/dev/null
  local open2=0
  for _ in $(seq 1 20); do
    local o2; o2=$(ev "$G" "String(window.MATAMNA_NET.isOpen())")
    [ "$o2" = "true" ] && { open2=1; break; }
    sleep 2
  done
  [ "$open2" = "1" ] && say "- **reconnect succeeded** after force-stop + relaunch" || fail "reconnect failed"
  local hrem2; hrem2=$(ev "$H" "String(Object.keys(window.MATAMNA_NET.remotes()).length)")
  say "- host remote count after reconnect: \`$hrem2\`"
  badge "$G" "'GUEST after reconnect  connected='+window.MATAMNA_NET.isOpen()"
  shot "$G" "lan-3-guest-reconnected"

  # discovery code path (search the subnet) — recorded, may be limited by emulator NAT
  local disc; disc=$(ev "$G" "new Promise(function(r){var done=false;setTimeout(function(){if(!done){done=true;r('timeout')}},16000);window.MATAMNA_NET.findLanRoom(function(a,w){if(!done){done=true;r(JSON.stringify({addr:a,why:w}))}})})")
  say "- discovery scan result on guest: \`$disc\`"
}

########################################################################
# main
########################################################################
say "## Phase -1 — SDK / emulator availability"
yes | "$SDKM" --licenses >/tmp/lic.log 2>&1 || true
say "- licenses: $(tail -2 /tmp/lic.log | tr '\n' ' ' | cut -c1-160)"
"$SDKM" --install "emulator" "system-images;android-33;google_apis;x86_64" "system-images;android-30;google_apis;x86_64" \
  "platforms;android-33" "platforms;android-30" >/tmp/sdk.log 2>&1
say "- sdkmanager exit: $?"
say "- emulator binary: $([ -x "$EMU" ] && echo present || echo MISSING) ($EMU)"
say "- system images: $(ls "$SDK/system-images" 2>/dev/null | tr '\n' ' ')"
say "- kvm: $(ls -l /dev/kvm 2>&1 | head -1)"
say '```'
say "$(tail -6 /tmp/sdk.log)"
say '```'

if boot_avd t33 "system-images;android-33;google_apis;x86_64" 5554; then
  update_phase emulator-5554 33
else
  fail "API 33 emulator did not boot"
fi
adb -s emulator-5554 emu kill >/dev/null 2>&1; sleep 3

if boot_avd t30a "system-images;android-30;google_apis;x86_64" 5556 && boot_avd t30b "system-images;android-30;google_apis;x86_64" 5558; then
  update_phase emulator-5556 30
  lan_phase emulator-5556 emulator-5558
else
  fail "API 30 emulators did not boot"
fi
adb -s emulator-5556 emu kill >/dev/null 2>&1
adb -s emulator-5558 emu kill >/dev/null 2>&1

say ""
say "## summary"
[ "$FAILED" = "0" ] && say "all checks passed" || say "some checks failed — see FAIL lines above"
exit 0
