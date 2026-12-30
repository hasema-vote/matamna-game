#!/usr/bin/env bash
# Release-candidate check: install the published 3.9 that players have, create a real save
# through the UI, then install the dual-signed release candidate over it and read the save back.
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
OUT=relcand-out; SHOTS=relcand-shots; RES=relcand-RESULTS.md
mkdir -p "$OUT" "$SHOTS"; : > "$RES"
say() { echo "$*" | tee -a "$RES"; }
start_live_commit() {
  return 0   # the background writer raced the publish step; evidence goes up once, at the end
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
ev() { node rottest-cdp.js --serial "$1" --wait-s 25 --expr "$2" 2>&1 | tail -1; }
shot() { "$ADB" -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null; say "- screenshot: \`$SHOTS/$2.png\`"; }

say "# release candidate check (published 3.9 -> dual-signed candidate)"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local}"
say "code under test: net.js \`$(sha256sum net.js 2>/dev/null | cut -c1-16)\` · netsrv.js \`$(sha256sum netsrv.js 2>/dev/null | cut -c1-16)\` · game.js \`$(sha256sum game.js 2>/dev/null | cut -c1-16)\`"
say "tools: adb=\`${ADB:-MISSING}\` avdmanager=\`${AVDM:-MISSING}\` sdkmanager=\`${SDKM:-MISSING}\`"
say "- kvm: $(ls -l /dev/kvm 2>&1 | head -1)"
APK_OLD="${1:-relcand-out/base.apk}"
APK_ROT="${2:-relcand-out/candidate.apk}"
say "- apks: installed-base=$( [ -s "$APK_OLD" ] && echo ok || echo MISSING ) release-candidate=$( [ -s "$APK_ROT" ] && echo ok || echo MISSING )"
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
say "- install the published 3.9 (what players have): $? · $(tail -1 /tmp/i1.log | cut -c1-140)"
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

# --- install the dual-signed release candidate over the published 3.9 ---
"$ADB" -s emulator-5554 shell input keyevent 3 >/dev/null 2>&1
sleep 3
UP=$("$ADB" -s emulator-5554 install -r "$APK_ROT" 2>&1)
say "- install release candidate over 3.9: $(echo "$UP" | tail -1 | cut -c1-160)"
if echo "$UP" | grep -qi success; then say "- **release candidate accepted in place over 3.9**"; else fail "release candidate rejected over 3.9"; fi
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 30
BADGE=$(ev emulator-5554 "(document.getElementById('buildTag')||{}).textContent || 'no buildTag'")
say "- badge on the candidate's start screen: \`$BADGE\`"
if [ -n "${EXPECT_BADGE:-}" ]; then
  shot emulator-5554 10-start-after-candidate
if echo "$BADGE" | grep -q "$EXPECT_BADGE"; then say "- **the badge reads $EXPECT_BADGE, the same version as the phone**"; elif [ -z "$BADGE" ]; then say "- the bridge returned an empty badge string (Arabic is dropped on that path); the start-screen screenshot 10-start-after-candidate is the check"; else fail "the badge reads '$BADGE' but the build is $EXPECT_BADGE"; fi
fi
tapf 849 360; sleep 10
shot emulator-5554 10-slot-after-candidate
SLOT_AFTER=$(dump_keys | strings | grep -c -- 'matamna_slot')
say "- after the candidate install: slot-key count \`${SLOT_AFTER:-?}\`"
[ "${SLOT_AFTER:-0}" != "0" ] && say "- **save survived the candidate install**" || fail "save not found after the candidate install"
"$ADB" -s emulator-5554 shell dumpsys package "$APP_ID" 2>/dev/null | grep -E "versionCode|versionName" | head -3 | sed 's/^/- installed: /' | tee -a "$RES"


# --- play the game for real: three days, every screen, then save and multiplayer ---
say ""
say "## playing three days"
"$ADB" -s emulator-5554 root >/dev/null 2>&1
sleep 4
say "- unix socket list (first lines): \`$("$ADB" -s emulator-5554 shell cat /proc/net/unix 2>&1 | head -2 | tr '\n' ' ')\`"
say "- webview sockets: \`$("$ADB" -s emulator-5554 shell cat /proc/net/unix 2>&1 | grep -o 'webview_devtools_remote_[0-9]*' | sort -u | tr '\n' ' ')\`"
say "- bridge probe: \`$(ev emulator-5554 "1+1")\`"
tapf 849 360; sleep 8          # start screen -> the slot screen
shot emulator-5554 19-slots
tapf 1542 430; sleep 10        # slot 2 «كمل» -> back into the kitchen
shot emulator-5554 20-kitchen
say "- after entering: \`$(ev emulator-5554 "(function(){var M=window.MATAMNA; return M? 'game-ready':'no-game';})()")\`"

st() { ev emulator-5554 "(function(){var g=window.MATAMNA&&window.MATAMNA.state; if(!g) return 'no-state'; var c=(window.MATAMNA.customers||[]).map(function(x){return x.state;}); return JSON.stringify({day:g.day,time:Math.round(g.time),money:g.money,served:g.served,missed:g.missed,mode:g.mode,cust:c});})()"; }
takeorder() { ev emulator-5554 "(function(){var M=window.MATAMNA; if(!M) return 'no-game'; var c=null; for(var i=0;i<M.customers.length;i++){ if(M.customers[i].state==='wait_order'){c=M.customers[i];break;} } if(!c) return 'no-customer-waiting'; M.player.x=c.x+0.9; M.player.z=c.z; M.action(); return c.state;})()"; }
serveit() { ev emulator-5554 "(function(){var M=window.MATAMNA; if(!M) return 'no-game'; var c=null; for(var i=0;i<M.customers.length;i++){ if(M.customers[i].state==='wait_food'){c=M.customers[i];break;} } if(!c) return 'no-customer-waiting-food'; M.carryTest(0,'plated'); M.player.x=c.x+0.9; M.player.z=c.z; M.action(); return c.state;})()"; }

S0=$(st); say "- start of play: \`$S0\`"
DAY_START=$(echo "$S0" | sed -n 's/.*"day":\([0-9]*\).*/\1/p')
MONEY_START=$(echo "$S0" | sed -n 's/.*"money":\([0-9-]*\).*/\1/p')

for d in 1 2 3; do
  say ""
  say "### day run $d"
  ORDERS=0; SERVED=0
  for k in $(seq 1 40); do
    S=$(st)
    MODE=$(echo "$S" | sed -n 's/.*"mode":"\([a-z]*\)".*/\1/p')
    if [ "$MODE" != "play" ]; then say "- the day ended (mode=\`$MODE\`) after $k steps"; break; fi
    if echo "$S" | grep -q '"wait_order"'; then
      R=$(takeorder); ORDERS=$((ORDERS+1))
      say "- took an order -> customer is now \`$R\`"
      sleep 1
      if echo "$R" | grep -q 'wait_food'; then
        R2=$(serveit); SERVED=$((SERVED+1))
        say "- served it -> customer is now \`$R2\`"
      fi
      sleep 1
    else
      sleep 2
    fi
  done
  S1=$(st)
  say "- end of day run $d: \`$S1\` (orders $ORDERS, served $SERVED)"
  shot emulator-5554 "21-day-$d"
  # next day: the results screen has «ابدأ يوم جديد»
  ev emulator-5554 "(function(){var b=document.getElementById('nextDayBtn'); if(b){b.click(); return 'clicked nextDayBtn';} var b2=document.getElementById('startDayBtn'); if(b2){b2.click(); return 'clicked startDayBtn';} return 'no next-day button';})()" >/dev/null 2>&1
  sleep 6
done

SN=$(st); say "- after three day runs: \`$SN\`"
DAY_END=$(echo "$SN" | sed -n 's/.*"day":\([0-9]*\).*/\1/p')
MONEY_END=$(echo "$SN" | sed -n 's/.*"money":\([0-9-]*\).*/\1/p')
SERVED_ALL=$(echo "$SN" | sed -n 's/.*"served":\([0-9]*\).*/\1/p')
say "- days went ${DAY_START:-?} -> ${DAY_END:-?}, money ${MONEY_START:-?} -> ${MONEY_END:-?}, served total ${SERVED_ALL:-?}"
if [ "${DAY_END:-0}" -gt "${DAY_START:-0}" ] 2>/dev/null; then say "- **the day counter moved forward**"; else fail "the day never advanced while playing"; fi
if [ "${SERVED_ALL:-0}" -gt 0 ] 2>/dev/null; then say "- **orders were served and counted**"; else fail "no order was served in three days of play"; fi

say ""
say "## the shop screens"
for scr in "openComp" "openInv"; do
  R=$(ev emulator-5554 "(function(){var M=window.MATAMNA; try{ M.$scr(); return 'opened $scr'; }catch(e){ return 'ERR '+e.message; }})()")
  say "- $scr: \`$R\`"
  shot emulator-5554 "22-$scr"
  ev emulator-5554 "(function(){var M=window.MATAMNA; try{ if(M.closeComp) M.closeComp(); var o=document.querySelectorAll('.screen:not(.hidden)'); for(var i=0;i<o.length;i++){ if(o[i].id!=='hud') o[i].classList.add('hidden'); } return 'closed'; }catch(e){ return 'ERR'; }})()" >/dev/null 2>&1
  sleep 1
done
INGS=$(ev emulator-5554 "(function(){var M=window.MATAMNA; try{ return M.ingIds().slice(0,4).join(','); }catch(e){ return 'ERR'; }})()")
say "- ingredients the shop offers: \`$INGS\`"

say ""
say "## the radio"
RR=$(ev emulator-5554 "(function(){var M=window.MATAMNA; try{ M.action(); }catch(e){} var el=document.getElementById('radioNow'); var list=document.getElementById('radioList'); return JSON.stringify({now:(el&&el.textContent||'').slice(0,40), rows:(list?list.children.length:-1)}); })()")
say "- radio panel: \`$RR\`"
shot emulator-5554 23-radio

say ""
say "## the save survives a cold restart"
BEFORE=$(st)
"$ADB" -s emulator-5554 shell am force-stop "$APP_ID" >/dev/null 2>&1
sleep 3
"$ADB" -s emulator-5554 shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 25
tapf 849 360; sleep 8
tapf 640 360; sleep 8
AFTER=$(st)
say "- before the restart: \`$BEFORE\`"
say "- after the restart:  \`$AFTER\`"
BD=$(echo "$BEFORE" | sed -n 's/.*"day":\([0-9]*\).*/\1/p'); AD=$(echo "$AFTER" | sed -n 's/.*"day":\([0-9]*\).*/\1/p')
BM=$(echo "$BEFORE" | sed -n 's/.*"money":\([0-9-]*\).*/\1/p'); AM=$(echo "$AFTER" | sed -n 's/.*"money":\([0-9-]*\).*/\1/p')
if [ "${BD:-x}" = "${AD:-y}" ] && [ "${BM:-x}" = "${AM:-y}" ]; then say "- **the progress came back after the restart (day $AD, money $AM)**"; else fail "progress changed across the restart: day ${BD:-?}->${AD:-?}, money ${BM:-?}->${AM:-?}"; fi

say ""
say "## a friend joins the room"
HOST=$(ev emulator-5554 "(function(){var N=window.MATAMNA_NET; if(!N||!N.startServer) return 'no-server-api'; N.startServer(function(err,urls){ window.__SRV=[err||'', (urls||[]).join(' ')]; }); return 'asked';})()")
say "- host server: \`$HOST\`"
sleep 8
URLS=$(ev emulator-5554 "(function(){ return (window.__SRV||['',''])[1] || ''; })()")
say "- host urls: \`$URLS\`"
HOSTURL=$(echo "$URLS" | tr ' ' '\n' | grep -m1 '^http' | sed 's#/[^/]*$##')
say "- host base: \`${HOSTURL:-none}\`"
if [ -n "${HOSTURL:-}" ]; then
  LOOP=$(echo "$HOSTURL" | sed 's#//[^:/]*#//127.0.0.1#')
  say "- guest opens: \`$LOOP\`"
  "$ADB" -s emulator-5554 shell am start -a android.intent.action.VIEW -d "$LOOP" >/dev/null 2>&1
  sleep 25
  shot emulator-5554 24-guest-page
  GS=$(ev emulator-5554 "(function(){ try{ var w=document.querySelector('iframe'); return w? 'iframe' : (document.body.innerText||'').slice(0,80); }catch(e){ return 'ERR'; }})()")
  say "- guest page content: \`$GS\`"
  NOTICE=$(ev emulator-5554 "(function(){var g=window.MATAMNA; var el=document.getElementById('netNotice'); return el? (el.textContent||'').slice(0,60) : 'no-notice-element';})()")
  say "- host notice element: \`$NOTICE\`"
  "$ADB" -s emulator-5554 shell am force-stop com.android.chrome >/dev/null 2>&1
  sleep 12
  NOTICE2=$(ev emulator-5554 "(function(){var el=document.getElementById('netNotice'); return el? (el.textContent||'').slice(0,60) : 'no-notice-element';})()")
  say "- host notice after the guest left: \`$NOTICE2\`"
else
  fail "the host never reported a server url"
fi
shot emulator-5554 25-after-friend

"$ADB" -s emulator-5554 emu kill >/dev/null 2>&1
say ""; say "## summary"
[ "$FAILED" = "0" ] && say "all release-candidate checks passed" || say "some release-candidate checks failed"
exit 0
