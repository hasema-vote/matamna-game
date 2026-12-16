#!/usr/bin/env bash
# Narrow Android diagnostic: can ONE emulator boot at all, and does a disposable-key
# update keep synthetic save data? Nothing else. No LAN, no second device, no real keys.
set -uo pipefail

APP_ID="${APP_ID:-com.hasema.rottest}"
KEYPASS="${KEYPASS:-rot-test-disposable-2026}"
SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
EMU="$SDK/emulator/emulator"
AVDM="$(ls -d "$SDK"/cmdline-tools/*/bin/avdmanager 2>/dev/null | head -1)"
SDKM="$(ls -d "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | head -1)"
ADB="$SDK/platform-tools/adb"
[ -x "$ADB" ] || ADB="$(command -v adb || true)"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
OUT=rottest-out; SHOTS=rottest-shots; RES=rottest-RESULTS.md
mkdir -p "$OUT" "$SHOTS"; : > "$RES"
FAILED=0
say() { echo "$*" | tee -a "$RES"; }
start_live_commit() {
  [ -n "${GITHUB_ACTIONS:-}" ] || return 0
  ( while true; do
      sleep 45
      git add -f "$RES" "$SHOTS" 2>/dev/null || true
      git -c user.name=rot-test -c user.email=rot-test@users.noreply.github.com commit -qm "narrow live evidence [skip ci]" 2>/dev/null && git push -q 2>/dev/null || true
    done ) &
  LIVE_COMMIT_PID=$!
}
stop_live_commit() { [ -n "${LIVE_COMMIT_PID:-}" ] && kill "$LIVE_COMMIT_PID" 2>/dev/null; }
trap stop_live_commit EXIT
start_live_commit
fail() { say "- **FAIL**: $*"; FAILED=1; }
ev() { node rottest-cdp.js --serial "$1" --wait-s 25 --expr "$2" 2>/dev/null; }
shot() { "$ADB" -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null; say "- screenshot: \`$SHOTS/$2.png\`"; }

say "# narrow Android diagnostic (single emulator, disposable keys only)"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local}"
say "code under test: net.js \`$(sha256sum net.js 2>/dev/null | cut -c1-16)\` · netsrv.js \`$(sha256sum netsrv.js 2>/dev/null | cut -c1-16)\` · game.js \`$(sha256sum game.js 2>/dev/null | cut -c1-16)\`"
say "tools: adb=\`${ADB:-MISSING}\` avdmanager=\`${AVDM:-MISSING}\` sdkmanager=\`${SDKM:-MISSING}\`"
say "- kvm: $(ls -l /dev/kvm 2>&1 | head -1)"

APK_V1="${1:-rottest-out/v1.apk}"
APK_V2="${2:-rottest-out/v2.apk}"
say ""
say "## Phase 0 - disposable keys (in-runner only)"
keytool -genkeypair -keystore "$OUT/kA.jks" -storetype PKCS12 -alias a -keyalg RSA -keysize 2048 \
  -validity 400 -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Rot Test A, O=Disposable, C=EG" >/dev/null 2>&1
keytool -genkeypair -keystore "$OUT/kB.jks" -storetype PKCS12 -alias b -keyalg RSA -keysize 2048 \
  -validity 400 -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Rot Test B, O=Disposable, C=EG" >/dev/null 2>&1
"$BT/apksigner" rotate --out "$OUT/lineage.bin" \
  --old-signer --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --new-signer --ks "$OUT/kB.jks" --ks-key-alias b --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" >/dev/null 2>&1
"$BT/zipalign" -f 4 "$APK_V1" "$OUT/a1.apk" >/dev/null 2>&1
"$BT/zipalign" -f 4 "$APK_V2" "$OUT/a2.apk" >/dev/null 2>&1
"$BT/apksigner" sign --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --out "$OUT/appA.apk" "$OUT/a1.apk" >/dev/null 2>&1
"$BT/apksigner" sign --ks "$OUT/kA.jks" --ks-key-alias a --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --next-signer --ks "$OUT/kB.jks" --ks-key-alias b --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" \
  --lineage "$OUT/lineage.bin" --rotation-min-sdk-version 28 --out "$OUT/appAB.apk" "$OUT/a2.apk" >/dev/null 2>&1
say "- lineage: $([ -s "$OUT/lineage.bin" ] && echo created || echo MISSING) · appA: $([ -s "$OUT/appA.apk" ] && echo ok || echo MISSING) · appAB: $([ -s "$OUT/appAB.apk" ] && echo ok || echo MISSING)"

# --- 1. one system image only, quiet ---
"$SDKM" --install "emulator" "system-images;android-30;google_apis;x86_64" "platforms;android-30" >/tmp/sdk.log 2>&1
say "- sdkmanager exit: $? · log bytes: $(stat -c%s /tmp/sdk.log 2>/dev/null)"
say "- emulator binary: $([ -x "$EMU" ] && echo present || echo MISSING)"
say "- image dir: $(ls -d "$SDK"/system-images/android-30/google_apis/x86_64 2>/dev/null || echo MISSING)"

# --- 2. create the AVD in ONE explicit directory the emulator also uses ---
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
say ""
say "## AVD location"
say "- HOME=\`$HOME\` · ANDROID_AVD_HOME=\`$ANDROID_AVD_HOME\` · ANDROID_SDK_HOME=\`${ANDROID_SDK_HOME:-unset}\` · ANDROID_SDK_ROOT=\`${ANDROID_SDK_ROOT:-unset}\`"
{ echo no | "$AVDM" create avd -n narrow30 -k "system-images;android-30;google_apis;x86_64" -d pixel_5 -p "$ANDROID_AVD_HOME/narrow30.avd" --force; } >/tmp/avd.log 2>&1
CREATE_RC=$?
say "- avd create exit: $CREATE_RC"
say "- create log: $(tr '\r\n' '  ' < /tmp/avd.log | grep -viE 'loading local repository|^\s*\[|^$' | tail -3 | cut -c1-300)"
say "- files in AVD home: $(ls "$ANDROID_AVD_HOME" 2>/dev/null | tr '\n' ' ')"
LIST=$("$EMU" -list-avds 2>&1 | tr '\n' ' ')
say "- emulator -list-avds: \`$LIST\`"
if ! echo "$LIST" | grep -q 'narrow30'; then
  say "- **FAIL**: emulator cannot see the AVD we just created (list-avds above)"
  AVDLIST=$("$AVDM" list avd 2>&1 | tr '\n' ' ')
  say "- avdmanager list avd: ${AVDLIST:0:300}"
  say ""; say "## summary"; say "stopped before boot: AVD not visible to the emulator"
  exit 0
fi
say "- **emulator lists narrow30** — same effective environment, safe to boot"

# --- 3. boot ONE emulator, hard cap 8 minutes ---
"$EMU" -avd narrow30 -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot \
  -gpu swiftshader_indirect -camera-back none -camera-front none -memory 2048 \
  >/tmp/emu.log 2>&1 &
EMU_PID=$!
say "- emulator started (pid $EMU_PID), log /tmp/emu.log"
BOOTED=0
for i in $(seq 1 32); do   # 32 x 15s = 8 min
  if [ -n "$ADB" ] && [ "$("$ADB" -s emulator-5554 shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; then BOOTED=1; break; fi
  sleep 15
done
say "- boot_completed after ~$((i*15))s: $BOOTED"
if [ "$BOOTED" != "1" ]; then
  say "- **FAIL**: emulator did not boot"
  say "- adb devices: $("$ADB" devices 2>&1 | tr '\n' ' ')"
  say "- emulator log tail:"
  say '```'
  say "$(tail -30 /tmp/emu.log)"
  say '```'
  kill "$EMU_PID" 2>/dev/null
  say ""; say "## summary"; say "stopped: no emulator, so no Android behaviour measured"
  exit 0
fi
say "- **emulator booted** (API 30, headless)"
"$ADB" -s emulator-5554 shell settings put global window_animation_scale 0 >/dev/null 2>&1
"$ADB" -s emulator-5554 shell input keyevent 82 >/dev/null 2>&1

# --- 3. disposable-key install, save marker, update, read marker ---
if [ ! -s "$OUT/appA.apk" ] || [ ! -s "$OUT/appAB.apk" ]; then
  say "- **FAIL**: disposable-key APKs missing from the build step"; exit 0
fi
"$ADB" -s emulator-5554 install -r "$OUT/appA.apk" >/tmp/i1.log 2>&1
say "- install v1 (disposable key A): $? · $(tail -1 /tmp/i1.log | cut -c1-120)"
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 8
MARK="save-$(date +%s)"
GOT=$(ev emulator-5554 "localStorage.setItem('rottest_marker','$MARK'); localStorage.getItem('rottest_marker')")
say "- wrote save marker: \`$GOT\`"
shot emulator-5554 1-before-update
UP=$("$ADB" -s emulator-5554 install -r "$OUT/appAB.apk" 2>&1)
say "- update install (rotation-signed): $(echo "$UP" | tail -1 | cut -c1-140)"
if echo "$UP" | grep -qi success; then say "- **in-place update accepted**"; else fail "update rejected"; fi
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 8
AFTER=$(ev emulator-5554 "localStorage.getItem('rottest_marker')")
if [ "$AFTER" = "\"$MARK\"" ]; then say "- **save survived the update**: \`$AFTER\`"; else fail "save marker after update = $AFTER (expected $MARK)"; fi
shot emulator-5554 2-after-update
"$ADB" -s emulator-5554 emu kill >/dev/null 2>&1
say ""; say "## summary"
[ "$FAILED" = "0" ] && say "all narrow checks passed" || say "some narrow checks failed"
exit 0
