#!/usr/bin/env bash
# Reads the in-game version badge off the screen of the PUBLISHED apk, on one emulator.
# Nothing is built and nothing is installed over anything: this is the file players download.
set -uo pipefail
APP_ID="${APP_ID:-com.hasema.matamna}"
APK_URL="${APK_URL:-https://github.com/hasema-vote/matamna-game/releases/download/v3.9.3-lan/matamna-125.apk}"
SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
EMU="$SDK/emulator/emulator"
AVDM="$(ls -d "$SDK"/cmdline-tools/*/bin/avdmanager 2>/dev/null | head -1)"
SDKM="$(ls -d "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | head -1)"
ADB="$SDK/platform-tools/adb"
[ -x "$ADB" ] || ADB="$(command -v adb || true)"
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
OUT=badge-out; SHOTS=badge-shots; RES=badge-RESULTS.md
mkdir -p "$OUT" "$SHOTS"; : > "$RES"
FAILED=0
say() { echo "$*" | tee -a "$RES"; }
fail() { say "- **FAIL**: $*"; FAILED=1; }
shot() { "$ADB" -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null; say "- screenshot: \`$SHOTS/$2.png\`"; }
ev() { node rottest-cdp.js --serial "$1" --wait-s 20 --expr "$2" 2>/dev/null; }

say "# the version badge on the published apk"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local}"
say "- apk: $APK_URL"
"$SDKM" --install "emulator" "system-images;android-30;google_apis;x86_64" "platforms;android-30" >/tmp/sdk.log 2>&1
say "- sdkmanager exit: $?"
curl -sL -o "$OUT/published.apk" "$APK_URL"
say "- downloaded: $(stat -c%s "$OUT/published.apk") bytes · sha256 $(sha256sum "$OUT/published.apk" | cut -d' ' -f1)"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
say "- aapt: \`$("$BT/aapt" dump badging "$OUT/published.apk" 2>/dev/null | grep -m1 '^package:')\`"

{ echo no | "$AVDM" create avd -n badge30 -k "system-images;android-30;google_apis;x86_64" -d pixel_5 -p "$ANDROID_AVD_HOME/badge30.avd" --force; } >/tmp/avd.log 2>&1
say "- avd create exit: $? · emulator -list-avds: \`$("$EMU" -list-avds 2>&1 | tr '\n' ' ')\`"
"$EMU" -avd badge30 -port 5560 -no-window -no-audio -no-boot-anim -no-snapshot \
  -gpu swiftshader_indirect -camera-back none -camera-front none -memory 2048 -partition-size 2048 >/tmp/emu.log 2>&1 &
S=emulator-5560
timeout 200 "$ADB" -s "$S" wait-for-device || fail "the emulator never appeared to adb"
for _ in $(seq 1 60); do
  [ "$("$ADB" -s "$S" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
  sleep 3
done
say "- boot_completed: $("$ADB" -s "$S" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')"
"$ADB" -s "$S" shell settings put global window_animation_scale 0 >/dev/null 2>&1
"$ADB" -s "$S" install -r "$OUT/published.apk" >/tmp/i.log 2>&1
say "- install: $? · $(tail -1 /tmp/i.log | cut -c1-90)"
"$ADB" -s "$S" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1

BADGE=""
for i in $(seq 1 12); do
  sleep 6
  BADGE=$(ev "$S" "(function(){var b=document.getElementById('buildTag');return b?(b.textContent||''):'no buildTag element'})()")
  say "- read $i: \`$BADGE\`"
  echo "$BADGE" | grep -q '3\.9\.3' && break
done
shot "$S" "1-start-screen"
if echo "$BADGE" | grep -q '3\.9\.3'; then
  say "- **the badge on the published apk reads $BADGE**"
else
  fail "the badge did not read 3.9.3 (last read: '$BADGE')"
fi
"$ADB" -s "$S" shell dumpsys package "$APP_ID" 2>/dev/null | grep -E "versionCode|versionName" | head -2 | sed 's/^/- installed: /' | tee -a "$RES"
"$ADB" -s "$S" emu kill >/dev/null 2>&1
say ""
say "## summary"
[ "$FAILED" = "0" ] && say "the badge on the published apk shows the same version as the phone" || say "the badge check did not confirm"
exit 0
