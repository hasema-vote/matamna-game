#!/usr/bin/env bash
# Real-rotation diagnostic: the real Matamna package (com.hasema.matamna), the real
# old signing key for the installed build, then the rotation-signed update.
# Everything runs on a throwaway GitHub-hosted runner. The new key is decrypted from
# the repo's encrypted signing store; no key material is printed or committed.
set -uo pipefail

APP_ID="${APP_ID:-com.hasema.matamna}"
SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
EMU="$SDK/emulator/emulator"
AVDM="$(ls -d "$SDK"/cmdline-tools/*/bin/avdmanager 2>/dev/null | head -1)"
SDKM="$(ls -d "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | head -1)"
ADB="$SDK/platform-tools/adb"
[ -x "$ADB" ] || ADB="$(command -v adb || true)"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
OUT=realrot-out; SHOTS=realrot-shots; RES=realrot-RESULTS.md
mkdir -p "$OUT" "$SHOTS"; : > "$RES"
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

say "# real rotation diagnostic (real package, real old key, rotation-signed update)"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local}"
say "code under test: net.js \`$(sha256sum net.js 2>/dev/null | cut -c1-16)\` · netsrv.js \`$(sha256sum netsrv.js 2>/dev/null | cut -c1-16)\` · game.js \`$(sha256sum game.js 2>/dev/null | cut -c1-16)\`"
say "tools: adb=\`${ADB:-MISSING}\` avdmanager=\`${AVDM:-MISSING}\` sdkmanager=\`${SDKM:-MISSING}\`"
say "- kvm: $(ls -l /dev/kvm 2>&1 | head -1)"
APK_OLD="${1:-realrot-out/appOld.apk}"
APK_ROT="${2:-realrot-out/appRot.apk}"
APK_NEW="${3:-realrot-out/appNew.apk}"
say "- apks: old=$( [ -s "$APK_OLD" ] && echo ok || echo MISSING ) rot=$( [ -s "$APK_ROT" ] && echo ok || echo MISSING ) new=$( [ -s "$APK_NEW" ] && echo ok || echo MISSING )"
say ""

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

# --- install the old-key build (what a player already has) ---
"$ADB" -s emulator-5554 install -r "$APK_OLD" >/tmp/i1.log 2>&1
say "- install old-key build: $? · $(tail -1 /tmp/i1.log | cut -c1-140)"
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 22
shot emulator-5554 1-start-screen

# --- in-game save through the UI, with clearly synthetic progress ---
NAME="TESTSAVE1"
SIZE=$("$ADB" -s emulator-5554 shell wm size 2>/dev/null | tr -d '\r' | awk -F': ' '{print $2}' | head -1)
W=$(echo "$SIZE" | cut -dx -f1); H=$(echo "$SIZE" | cut -dx -f2)
[ -n "$W" ] && [ -n "$H" ] || { W=1080; H=2340; }
if [ "$W" -lt "$H" ]; then T=$W; W=$H; H=$T; fi
say "- screen size (landscape): ${W}x${H}"
tapf() { "$ADB" -s emulator-5554 shell input tap "$(( W * $1 / 1000 ))" "$(( H * $2 / 1000 ))" >/dev/null 2>&1; }
typeslow() {
  local s="$1" i c
  for ((i = 0; i < ${#s}; i++)); do
    c="${s:i:1}"
    "$ADB" -s emulator-5554 shell input text "$c" >/dev/null 2>&1
    sleep 0.45
  done
}

# start screen: player name, then «ابدأ اللعب» -> «اختر مطعمك»
tapf 849 284; sleep 2
typeslow "$NAME"
sleep 2
"$ADB" -s emulator-5554 shell input keyevent 111 >/dev/null 2>&1
sleep 1
tapf 849 360; sleep 8
shot emulator-5554 2-slot-screen

# --- slot 2: focus the name box, type, prove it landed, start new ---
tapf 682 465; sleep 3
shot emulator-5554 3-name-field-focused
typeslow "$NAME"
sleep 2
shot emulator-5554 4-name-typed
"$ADB" -s emulator-5554 shell input keyevent 111 >/dev/null 2>&1   # close soft keyboard
sleep 1
shot emulator-5554 5-name-ready
tapf 573 465; sleep 8                                              # «ابدأ جديد» on slot 2
shot emulator-5554 6-after-start-new
# tutorial screen -> actually start the game so it writes the save
tapf 701 870; sleep 15
shot emulator-5554 7-gameplay

LDB="./app_webview/Default/Local Storage/leveldb"
dump_ls() { "$ADB" -s emulator-5554 shell "run-as $APP_ID ls -la \"$LDB\" 2>&1 | head -20" 2>/dev/null | tr '\r\n' '  '; }
dump_keys() { "$ADB" -s emulator-5554 shell "run-as $APP_ID sh -c 'cat \"$LDB/\"* 2>/dev/null; cat ./shared_prefs/*.xml 2>/dev/null'" 2>/dev/null; }
COUNT_BEFORE=$(dump_keys | strings | grep -c -- "$NAME")
SLOT_BEFORE=$(dump_keys | strings | grep -c -- 'matamna_slot')
say "- storage listing: $(dump_ls | cut -c1-300)"
say "- right after the UI save: \`$NAME\` count \`${COUNT_BEFORE:-?}\` · slot-key count \`${SLOT_BEFORE:-?}\`"

# --- cold restart, then read the save back through the slot screen itself ---
"$ADB" -s emulator-5554 shell input keyevent 3 >/dev/null 2>&1
sleep 4
"$ADB" -s emulator-5554 shell am force-stop "$APP_ID" >/dev/null 2>&1
sleep 3
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 30
shot emulator-5554 8-start-after-restart
tapf 849 360; sleep 10
shot emulator-5554 9-slot-after-restart
COUNT_RESTART=$(dump_keys | strings | grep -c -- "$NAME")
SLOT_RESTART=$(dump_keys | strings | grep -c -- 'matamna_slot')
say "- after cold restart on the old-key build: \`$NAME\` count \`${COUNT_RESTART:-?}\` · slot-key count \`${SLOT_RESTART:-?}\`"
if [ "${SLOT_RESTART:-0}" = "0" ] || [ -z "${SLOT_RESTART:-}" ]; then
  say "- **STOP**: no save in the real app storage before any update, so retention cannot be classified"
  say ""; say "## summary"; say "stopped before the update: save not verifiable"
  "$ADB" -s emulator-5554 emu kill >/dev/null 2>&1
  exit 0
fi

# --- update 1: rotation-signed (old key + new key with lineage) over the old-key install ---
"$ADB" -s emulator-5554 shell input keyevent 3 >/dev/null 2>&1
sleep 3
UP1=$("$ADB" -s emulator-5554 install -r "$APK_ROT" 2>&1)
say "- update 1 (old + new with rotation lineage): $(echo "$UP1" | tail -1 | cut -c1-160)"
if echo "$UP1" | grep -qi success; then say "- **update 1 accepted in place**"; else fail "update 1 rejected"; fi
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 30
tapf 849 360; sleep 10
shot emulator-5554 10-slot-after-rotation-update
SLOT_1=$(dump_keys | strings | grep -c -- 'matamna_slot')
say "- after update 1: slot-key count \`${SLOT_1:-?}\`"
[ "${SLOT_1:-0}" != "0" ] && say "- **save survived the rotation update**" || fail "save not found after the rotation update"

# --- update 2: new key alone, to show the lineage carries forward ---
"$ADB" -s emulator-5554 shell input keyevent 3 >/dev/null 2>&1
sleep 3
UP2=$("$ADB" -s emulator-5554 install -r "$APK_NEW" 2>&1)
say "- update 2 (new key only): $(echo "$UP2" | tail -1 | cut -c1-160)"
if echo "$UP2" | grep -qi success; then say "- **update 2 accepted in place**"; else fail "update 2 rejected"; fi
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 30
tapf 849 360; sleep 10
shot emulator-5554 11-slot-after-newkey-update
SLOT_2=$(dump_keys | strings | grep -c -- 'matamna_slot')
say "- after update 2: slot-key count \`${SLOT_2:-?}\`"
[ "${SLOT_2:-0}" != "0" ] && say "- **save survived the new-key-only update**" || fail "save not found after the new-key update"

"$ADB" -s emulator-5554 emu kill >/dev/null 2>&1
say ""; say "## summary"
[ "$FAILED" = "0" ] && say "all real-rotation checks passed" || say "some real-rotation checks failed"
exit 0
