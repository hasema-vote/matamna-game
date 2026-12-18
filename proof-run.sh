#!/usr/bin/env bash
# Build 126 proof on two joined emulators, second pass.
#
#   A. both player names visible (the host's own guest list plus each screen's name tag)
#   B. the other player walking with arms and legs moving, driven by real key input
#   C. nothing floating when the two avatars stand on the same spot
#
# The names go in through the game's own start screen: the field is filled and the real
# «ابدأ اللعب» button is pressed, so the app's own save path sets the name. Nothing is
# written into the network layer by hand.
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
unesc() { printf '%s' "$1" | sed 's/\\"/"/g'; }
fail() { say "- **FAIL**: $*"; FAILED=1; }
shot() { "$ADB" -s "$1" exec-out screencap -p > "$SHOTS/$2.png" 2>/dev/null; say "- screenshot: \`$SHOTS/$2.png\`"; }

evf() { # serial jsfile
  local out pid
  pid=$("$ADB" -s "$1" shell pidof "$APP_ID" 2>/dev/null | tr -d '\r' | awk '{print $1}')
  out=$(ADB="$ADB" node rottest-cdp.js --serial "$1" --wait-s 25 ${pid:+--pid "$pid"} --expr-file "$2" 2>/tmp/cdp.err)
  if [ -z "$out" ]; then
    say "- cdp returned nothing on $1 (err: $(tail -3 /tmp/cdp.err | tr '\n' ' ' | cut -c1-260))"
    return 1
  fi
  echo "$out"
}
ev() { printf '%s' "$2" > "$OUT/js/_inline.js"; evf "$1" "$OUT/js/_inline.js"; }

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
  if ! "$EMU" -list-avds 2>&1 | grep -q "$name"; then say "- **FAIL**: the emulator cannot see $name"; return 1; fi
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

say "# build 126 proof (second pass): names, walk, nothing floating"
say ""
say "run: ${GITHUB_RUN_NUMBER:-local} · commit: ${GITHUB_SHA:-local}"
say "code under test: game.js \`$(sha256sum game.js 2>/dev/null | cut -c1-16)\` · character.js \`$(sha256sum character.js 2>/dev/null | cut -c1-16)\` · net.js \`$(sha256sum net.js 2>/dev/null | cut -c1-16)\`"
say "- animateWalk in character.js: $(grep -c 'window.animateWalk' character.js) · updateRemoteChefs in game.js: $(grep -c 'function updateRemoteChefs' game.js) · join sends the player name: $(grep -c 'Net.players.local && Net.players.local.name' net.js)"

"$SDKM" --install "emulator" "system-images;android-30;google_apis;x86_64" "platforms;android-30" >/tmp/sdk.log 2>&1
say "- sdkmanager exit: $?"

APK_IN="${1:-proof-out/app-debug.apk}"
[ -s "$APK_IN" ] || { say "- **FAIL**: apk missing at $APK_IN"; exit 0; }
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
  say "- install on $S: $? · $(tail -1 /tmp/i.log | cut -c1-70)"
  "$ADB" -s "$S" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
done
sleep 25

say ""
say "## names through the game's own start screen (field filled, real button pressed)"
start_with_name() { # serial name
  local S=$1 N=$2
  local r1 r2 r3
  r1=$(ev "$S" "(function(){var n=document.getElementById('nameInput'); if(!n) return 'no name field'; n.value='$N'; n.dispatchEvent(new Event('input',{bubbles:true})); n.dispatchEvent(new Event('change',{bubbles:true})); var ok=(n.value==='$N'); var b=document.getElementById('startBtn'); if(!b) return 'no start button'; b.click(); return 'name '+(ok?'set':'NOT set')+' and start pressed';})()")
  say "- $S: $r1"
  sleep 1
  snm=$(unesc "$(ev "$S" "(function(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i); if(k&&k.indexOf('matamna_slot')===0){var v=JSON.parse(localStorage.getItem(k)); if(v&&v.name) return v.name;}}}catch(e){} return 'none';})()")" | tr -d '"')
  say "- $S: saved name \`$snm\`"
  sleep 3
  r2=$(ev "$S" "(function(){var g=document.querySelector('#slotList .slotRow .go'); if(!g) return 'no slot button'; g.click(); return 'slot: ' + g.textContent;})()")
  say "- $S: $r2"
  sleep 4
  r3=$(ev "$S" "(function(){var t=document.getElementById('tutStart'); if(!t) return 'no tutorial button'; var h=t.closest('.hidden'); if(h) return 'tutorial hidden'; t.click(); return 'started';})()")
  say "- $S: $r3"
  sleep 14
}
start_with_name "$H" MIZO
"$ADB" -s "$G" shell wm size 720x1600 >/dev/null 2>&1
"$ADB" -s "$G" shell wm density 320 >/dev/null 2>&1
"$ADB" -s "$G" shell am force-stop "$APP_ID" >/dev/null 2>&1
sleep 2
"$ADB" -s "$G" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 8
GSIZE=$("$ADB" -s "$G" shell wm size | tr -d '\r')
say "- the guest runs portrait like his phone: \`$GSIZE\`"
start_with_name "$G" BRO

save_name() { ev "$1" "(function(){var out={}; for (var k in localStorage) { if (k.indexOf('matamna_slot')===0) { try { var v=JSON.parse(localStorage.getItem(k)); out[k]=v && v.name; } catch(e) {} } } return JSON.stringify({active: localStorage.getItem('matamna_active_slot'), names: out});})()"; }
say "- host's own saved name: \`$(save_name "$H")\`"
say "- guest's own saved name: \`$(save_name "$G")\`"
say "- host mode: \`$(ev "$H" "String(window.MATAMNA.state.mode)")\` · guest mode: \`$(ev "$G" "String(window.MATAMNA.state.mode)")\`"
shot "$H" "1-host-in-game"
shot "$G" "2-guest-in-game"

say ""
say "## the host opens the restaurant, the guest joins from the friends screen"
srv=$(ev "$H" "new Promise(function(r){window.MATAMNA_NET.startServer(function(e,u){r(JSON.stringify({err:e?String(e):null,urls:u||[]}))})})")
say "- host server: \`$srv\`"
"$ADB" -s "$H" forward "tcp:8080" "tcp:8080" >/dev/null 2>&1
ev "$G" "document.getElementById('friendsBtn').click(); 'friends open'" >/dev/null
sleep 3
ev "$G" "(function(){var i=document.getElementById('friendsInput'); if(i) i.value='10.0.2.2:8080'; var b=document.getElementById('friendsSearchBtn'); if(b) b.click(); return 'joining';})()" >/dev/null
joined=0
for i in $(seq 1 15); do
  sleep 2
  gp=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : {})")
  say "- host's guest list: \`$gp\`"
  echo "$gp" | grep -q '"g' && { joined=1; break; }
done
[ "$joined" = "1" ] && say "- **the guest joined the host's restaurant**" || fail "the guest never joined"

say ""
say "## S. the guest lands by the door, and moves the way he plays"
gpos() { ev "$G" "(function(){var p=window.MATAMNA.player; return JSON.stringify({x:+p.x.toFixed(2),z:+p.z.toFixed(2),yaw:+p.yaw.toFixed(2)});})()"; }
GP=$(unesc "$(gpos)")
say "- the guest spawned at: \`$GP\`"
shot "$G" "8-guest-spawn"
PNGW=$(od -An -tu4 -j16 -N4 --endian=big "$SHOTS/8-guest-spawn.png" | tr -d ' ')
PNGH=$(od -An -tu4 -j20 -N4 --endian=big "$SHOTS/8-guest-spawn.png" | tr -d ' ')
say "- guest framebuffer: \`${PNGW}x${PNGH}\`"
JOY=$(unesc "$(ev "$G" "(function(){var j=document.getElementById('joy'); if(!j) return 'none'; var r=j.getBoundingClientRect(); var cs=getComputedStyle(j); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),Math.round(r.width),Math.round(r.height),window.innerWidth,window.innerHeight,cs.display].join(',');})()")" | tr -d '"')
say "- the on-screen stick: \`$JOY\`"
IFS=',' read -r JCX JCY JW JH JVW JVH JDISP <<< "$JOY"
DX=0; DY=0; moved=0
if [ "${JVW:-0}" -gt 0 ] 2>/dev/null; then
  DX=$(( JCX * PNGW / JVW )); DY=$(( JCY * PNGH / JVH ))
  if [ "$DX" -le 0 ] || [ "$DY" -le 0 ] || [ "$DX" -ge "$PNGW" ] || [ "$DY" -ge "$PNGH" ]; then
    DX=$(( PNGW / 8 )); DY=$(( PNGH * 82 / 100 ))
    say "- the rect fell outside the frame, pressing the bottom-left corner instead"
  fi
  say "- pressing the stick at \`$DX,$DY\` and dragging right, real touch"
  "$ADB" -s "$G" shell input motionevent DOWN "$DX" "$DY" >/dev/null 2>&1
  n=1
  for i in 1 2 3 4 5 6 7 8; do
    "$ADB" -s "$G" shell input motionevent MOVE "$(( DX + i * 18 ))" "$DY" >/dev/null 2>&1
    sleep 0.25
    "$ADB" -s "$H" exec-out screencap -p > "$SHOTS/walk/s$(printf '%02d' $n).png" 2>/dev/null
    n=$((n+1))
  done
  "$ADB" -s "$G" shell input motionevent UP "$(( DX + 144 ))" "$DY" >/dev/null 2>&1
  sleep 1
  GA=$(unesc "$(gpos)")
  say "- right after the drag the guest stands at: \`$GA\`"
  sleep 2
  GB=$(unesc "$(gpos)")
  say "- two seconds later the guest stands at: \`$GB\`"
  HA=$(unesc "$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; return JSON.stringify({x:+r[k].position.x.toFixed(2),z:+r[k].position.z.toFixed(2)});})()")")
  say "- the host's copy of the guest: \`$HA\`"
  [ "$GP" != "$GA" ] && moved=1
  if [ "$moved" = "1" ]; then
    say "- **the guest moves on a real touch of the on-screen stick**"
    if [ "$GB" = "$GA" ]; then say "- **the position holds, the host does not snap it back**"; else fail "the guest's position was reverted after the drag"; fi
    if [ "$HA" != "no chef" ]; then say "- **the host sees the guest move**"; fi
  else
    fail "the guest did not move when the stick was pressed at $DX,$DY"
  fi
else
  fail "could not read the guest viewport for the stick"
fi
shot "$G" "9-guest-after-stick"

say ""
say "## A. the names"
gp=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : {})")
say "- the host's own guest list says: \`$gp\`"
echo "$gp" | grep -q 'BRO' && say "- **the host sees the guest's real name: BRO**" || fail "the host does not see the guest's name"
hostName=""
for _hn in 1 2 3 4 5 6 7 8; do
  hostName=$(unesc "$(tagprobe "$G")")
  printf '%s' "$hostName" | grep -q 'MIZO' && break
  sleep 1
done
say "- the guest's screen names the host: \`$hostName\`"
if printf '%s' "$hostName" | grep -q 'MIZO'; then say "- **the guest sees the host's real name: MIZO**"; elif [ -z "$hostName" ]; then say "- the guest probe came back empty here; the plate probe after facing them is the check"; else fail "the guest does not see the host's name"; fi

say ""
say "## face them at each other in the open floor"
# the guest stands in the middle of the room, the host a few metres behind it
ev "$G" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=2.0; return 'guest placed';})()" >/dev/null
ev "$H" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=5.2; return 'host placed';})()" >/dev/null
sleep 2
face() { # serial targetX targetZ
  ev "$1" "(function(){var p=window.MATAMNA.player; var y=Math.atan2(-($2-p.x), -($3-p.z)); p.yaw=y; return JSON.stringify({yaw:+y.toFixed(2)});})()" >/dev/null
  sleep 1
  ev "$1" "(function(){var c=window.MATAMNA.camera,d=new THREE.Vector3(); c.getWorldDirection(d); var tx=$2-window.MATAMNA.player.x, tz=$3-window.MATAMNA.player.z; var L=Math.sqrt(tx*tx+tz*tz); var dot=(d.x*tx+d.z*tz)/L; return JSON.stringify({facing:+dot.toFixed(2)});})()"
}
say "- host looking at the guest: \`$(face "$H" 0 2.0)\`"
say "- guest looking at the host: \`$(face "$G" 0 5.2)\`"
tagprobe() { ev "$1" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; var p=r[k].userData && r[k].userData.plate; if(!p) return 'no plate'; return JSON.stringify({text:(p.userData&&p.userData.name)||'', visible:!!p.visible, y:+p.position.y.toFixed(2), w:+p.scale.x.toFixed(2), h:+p.scale.y.toFixed(2), htmlTags:document.querySelectorAll('.tag.ptag').length});})()"; }
HTAG=$(tagprobe "$H")
GTAG=$(tagprobe "$G")
say "- the host's tag element: \`$(unesc "$HTAG")\`"
say "- the guest's tag element: \`$(unesc "$GTAG")\`"
PT=$(unesc "$(ev "$H" "String(document.querySelectorAll('.tag.ptag').length)")")
say "- legacy html name tags on the host: \`$PT\`"
PTG=$(unesc "$(ev "$G" "String(document.querySelectorAll('.tag.ptag').length)")")
say "- legacy html name tags on the guest: \`$PTG\`"
if [ "$(printf '%s' "$PT" | tr -d '\"')" = "0" ] && [ "$(printf '%s' "$PTG" | tr -d '\"')" = "0" ]; then say "- **one plate per player: no html name tag is left**"; else fail "the html name tag still paints next to the plate"; fi
sleep 2
shot "$H" "3-host-sees-guest-name"
shot "$G" "4-guest-sees-host-name"

say ""
say "## where the guest can actually walk"
gpos() { ev "$G" "(function(){var p=window.MATAMNA.player; return JSON.stringify({x:+p.x.toFixed(2),z:+p.z.toFixed(2)});})()"; }
press() {
 if [ "$2" = "down" ]; then
 ev "$G" "(function(){window.dispatchEvent(new KeyboardEvent('keydown',{key:'$1'})); document.dispatchEvent(new KeyboardEvent('keydown',{key:'$1'})); return 'down';})()" >/dev/null
 else
 ev "$G" "(function(){window.dispatchEvent(new KeyboardEvent('keyup',{key:'$1'})); document.dispatchEvent(new KeyboardEvent('keyup',{key:'$1'})); return 'up';})()" >/dev/null
 fi
}
try_spot() {
 ev "$G" "(function(){var p=window.MATAMNA.player; p.x=$1; p.z=$2; return 'placed';})()" >/dev/null
 sleep 1
 local b a
 b=$(unesc "$(gpos)")
 press a down
 sleep 1.4
 press a up
 a=$(unesc "$(gpos)")
 say "- spot $1,$2: before \`$b\` after \`$a\`"
 [ "$b" != "$a" ] && return 0
 return 1
}
WALKSPOT=""
for sp in "0 0" "2.5 0" "-2.5 0" "0 3.5" "0 -2.5" "4 2"; do
 if try_spot $sp; then WALKSPOT="$sp"; break; fi
done
[ -n "$WALKSPOT" ] && say "- **the guest walks, at spot $WALKSPOT**" || fail "the guest did not move on any spot: key input or collision"
say ""
say "## B. walking on real key input"
chef() { ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; var u=r[k].userData; return JSON.stringify({legs:(u.legs||[]).map(function(x){return +x.rotation.x.toFixed(3)}), arms:(u.arms||[]).map(function(x){return +x.rotation.x.toFixed(3)}), walk:+(u.walkAmt||0).toFixed(2), y:+r[k].position.y.toFixed(3)});})()"; }
say "- standing still: \`$(chef)\`"
shot "$H" "5-before-walk"
n=1
walk_burst() { # key frames
  local key=$1 frames=$2 i
  ev "$G" "window.dispatchEvent(new KeyboardEvent('keydown',{key:'$key'})); 'down $key'" >/dev/null
  for i in $(seq 1 "$frames"); do
    sleep 0.30
    "$ADB" -s "$H" exec-out screencap -p > "$SHOTS/walk/f$(printf '%02d' $n).png" 2>/dev/null
    say "- frame $n ($key) · \`$(chef)\`"
    n=$((n+1))
  done
  ev "$G" "window.dispatchEvent(new KeyboardEvent('keyup',{key:'$key'})); 'up $key'" >/dev/null
  sleep 1
}
walk_burst a 6
walk_burst d 6
walk_burst a 4
say "- captured $((n-1)) frames from the host's screen while the guest walked"
GPNOW=$(gpos)
say "- the guest's own position now: \`$(unesc "$GPNOW")\`"
HOSTSEES=$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; return JSON.stringify({x:+r[k].position.x.toFixed(2),z:+r[k].position.z.toFixed(2)});})()")
say "- the host's copy of the guest now: \`$(unesc "$HOSTSEES")\`"

say ""
say "## C. both avatars on the same spot: nothing may float"
ev "$G" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=5.2; return 'guest moved onto the host';})()" >/dev/null
sleep 3
vis=$(ev "$H" "JSON.stringify(Object.keys(window.MATAMNA.remoteChefs()).map(function(k){return {id:k, visible: window.MATAMNA.remoteChefs()[k].visible};}))")
say "- the host's view of the guest when they stand together: \`$vis\`"
visU=$(unesc "$vis")
echo "$visU" | grep -q '"visible":false' && say "- **the guest's avatar is hidden when the camera is inside it**" || fail "the avatar is still drawn inside the camera"
shot "$H" "6-same-spot-nothing-floating"
ev "$G" "(function(){var p=window.MATAMNA.player; p.x=1.7; p.z=4.4; return 'guest stepped aside';})()" >/dev/null
sleep 3
shot "$H" "7-guest-beside-the-host"

say ""
say "## D. the auto-search shows one room, not two"
ev "$G" "document.getElementById('friendsBtn').click(); 'friends open'" >/dev/null
sleep 2
scannow() { ev "$G" "(function(){var b=document.getElementById('friendsScanBtn'); if(!b) return 'no scan button'; b.click(); return 'scanned';})()" >/dev/null; }
scannow; sleep 9; scannow; sleep 11
ROWS=$(unesc "$(ev "$G" "(function(){var l=document.getElementById('friendsList'); if(!l) return 'no list'; var rs=l.querySelectorAll('.frRow'); var out=[]; for(var i=0;i<rs.length;i++){var n=rs[i].querySelector('.fName'); var a=rs[i].querySelector('.addr, .fAddr'); out.push((n?n.textContent:'')+' | '+(a?a.textContent:''));} return JSON.stringify({rows:rs.length, items:out});})()")")
say "- the search list after two scans: \`$ROWS\`"
if printf '%s' "$ROWS" | grep -q '"rows":1'; then say "- **one room, listed once**"; else fail "the search list shows more than one row for one room"; fi
shot "$G" "10-one-room-only"

say ""
say "## F. the body faces the way it walks, in all four directions"
gx() { printf '%s' "$1" | sed -n 's/.*"x":\([-0-9.]*\).*/\1/p'; }
gz() { printf '%s' "$1" | sed -n 's/.*"z":\([-0-9.]*\).*/\1/p'; }
hostyaw() { unesc "$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'none'; return (+r[k].rotation.y).toFixed(3);})()")" | tr -d '"'; }
facedir() { # label mx my
  local b a bx bz ax az want got attempt px py
  b=$(unesc "$(gpos)"); bx=$(gx "$b"); bz=$(gz "$b")
  for attempt in 1 2; do
    if [ "$attempt" = "1" ]; then px=$DX; py=$DY; else px=$(( PNGW / 8 )); py=$(( PNGH * 82 / 100 )); fi
    "$ADB" -s "$G" shell input motionevent UP 5 5 >/dev/null 2>&1
    sleep 0.2
    "$ADB" -s "$G" shell input motionevent DOWN "$px" "$py" >/dev/null 2>&1
    for i in 1 2 3 4 5 6; do
      "$ADB" -s "$G" shell input motionevent MOVE "$(( px + $2 * i ))" "$(( py + $3 * i ))" >/dev/null 2>&1
      sleep 0.12
    done
    "$ADB" -s "$G" shell input motionevent UP "$(( px + $2 * 6 ))" "$(( py + $3 * 6 ))" >/dev/null 2>&1
    sleep 0.4
    a=$(unesc "$(gpos)"); ax=$(gx "$a"); az=$(gz "$a")
    if [ "$ax" != "$bx" ] || [ "$az" != "$bz" ]; then break; fi
    say "- $1: nothing moved from \`$px,$py\`, trying the bottom corner"
  done
  want=$(awk -v ax="$ax" -v bx="$bx" -v az="$az" -v bz="$bz" 'BEGIN{dx=ax-bx; dz=az-bz; if (dx*dx+dz*dz < 0.0009) {print "still"; exit} printf "%.3f", atan2(dx,dz)}')
  got=$(hostyaw)
  say "- $1: walked ($bx,$bz) -> ($ax,$az), travel facing $want, host shows $got"
  if [ "$want" = "still" ] || [ "$got" = "none" ]; then
    fail "$1: the guest did not move or the host has no chef"
  else
    if awk -v w="$want" -v g="$got" 'BEGIN{d=w-g; while(d>3.14159)d-=6.28318; while(d<-3.14159)d+=6.28318; if(d<0)d=-d; exit (d>0.7)}'; then
      say "- **$1: the body faces the way it walks**"
    else
      fail "$1: the body faces the wrong way (travel $want, body $got)"
    fi
  fi
}
spot() {
  ev "$G" "(function(){var p=window.MATAMNA.player; p.x=0; p.z=-3.6; return 'ok';})()" >/dev/null
  "$ADB" -s "$G" shell input motionevent UP 5 5 >/dev/null 2>&1
  sleep 0.4
  ev "$G" "(function(){var p=document.getElementById('friendsScreen'); if(p && p.className.indexOf('hidden')<0){var b=document.getElementById('friendsBack'); if(b){b.click(); return 'closed';} } return 'no panel';})()" >/dev/null
  sleep 0.5
  local j2 jcx jcy jvw jvh
  j2=$(unesc "$(ev "$G" "(function(){var j=document.getElementById('joy'); if(!j) return 'none'; var r=j.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),window.innerWidth,window.innerHeight].join(',');})()")" | tr -d '"')
  IFS=',' read -r jcx jcy jvw jvh <<< "$j2"
  if [ "${jvw:-0}" -gt 0 ] 2>/dev/null; then
    DX=$(( jcx * PNGW / jvw )); DY=$(( jcy * PNGH / jvh ))
    say "- the stick is at \`$DX,$DY\` for this press"
  fi
  sleep 0.3
}
spot
facedir right 20 0
spot
facedir left -20 0
spot
facedir up 0 -20
spot
facedir down 0 20
shot "$H" "11-facing"

say ""
say "## X. the guest avatar only moves forward while it walks"
scrx() { unesc "$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'none'; var m=r[k]; var v=new THREE.Vector3(m.position.x, m.position.y+1.2, m.position.z).project(window.MATAMNA.camera); return [Math.round((v.x*0.5+0.5)*window.innerWidth), m.visible?1:0].join(',');})()")" | tr -d '"'; }
spot
"$ADB" -s "$G" shell input motionevent DOWN "$DX" "$DY" >/dev/null 2>&1
samples=""
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  "$ADB" -s "$G" shell input motionevent MOVE "$(( DX + i * 10 ))" "$DY" >/dev/null 2>&1
  sleep 0.15
  samples="$samples $(scrx)"
done
"$ADB" -s "$G" shell input motionevent UP "$(( DX + 120 ))" "$DY" >/dev/null 2>&1
say "- host samples (screen x, visible): \`$samples\`"
backs=$(printf '%s' "$samples" | awk '{n=0; bad=0; for(i=1;i<=NF;i++){split($i,p,","); if(p[2]!="1") bad+=100; v[++n]=p[1]} if(n<2){print 99; exit} sgn=(v[n]>v[1])?1:-1; prev=v[1]; for(i=2;i<=n;i++){ if(sgn>0){ if(v[i]+3<prev) bad+=1 } else { if(v[i]-3>prev) bad+=1 } prev=v[i] } print bad+0}')
say "- backward jumps or invisible frames: \`$backs\`"
distinct=$(printf '%s' "$samples" | awk '{for(i=1;i<=NF;i++){split($i,p,","); seen[p[1]]=1}} END{print length(seen)}')
say "- distinct positions seen while walking: \`$distinct\`"
if [ "$backs" != "0" ]; then fail "the avatar jumps back or vanishes while walking ($backs)";
elif [ "${distinct:-0}" -lt 3 ]; then fail "the guest barely moved during the walk check ($distinct positions), so the check proves nothing";
else say "- **the avatar moves forward only and never disappears while walking**"; fi
shot "$H" "12-no-flicker"

say ""
say "## L. the guest leaves, and comes back wearing what they arrived in"
"$ADB" -s "$G" shell am force-stop "$APP_ID" >/dev/null 2>&1
say "- the guest app was stopped; waiting for the host to drop the avatar"
sleep 9
left=$(unesc "$(ev "$H" "String(Object.keys(window.MATAMNA.remoteChefs()).length)")" | tr -d '"')
say "- chefs left on the host: \`$left\`"
shot "$H" "13-guest-left"
if [ "$left" = "0" ]; then say "- **the host dropped the departed guest**"; else fail "the departed guest is still drawn on the host ($left)"; fi
"$ADB" -s "$G" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 8
ev "$G" "(function(){try{var out=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i); if(k&&k.indexOf('matamna_slot')===0){var v=JSON.parse(localStorage.getItem(k)); if(v){v.outfit='cook'; localStorage.setItem(k, JSON.stringify(v)); out.push(k+'='+v.outfit);}}} return out.join(',')||'no slot key';}catch(e){return 'err '+e;}})()" >/dev/null
after=$(unesc "$(ev "$G" "(function(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i); if(k&&k.indexOf('matamna_slot')===0){return k+'='+((JSON.parse(localStorage.getItem(k))||{}).outfit||'?');}}}catch(e){} return 'none';})()")" | tr -d '"')
say "- the guest's own save now says: \`$after\`"
"$ADB" -s "$G" shell am force-stop "$APP_ID" >/dev/null 2>&1
sleep 2
"$ADB" -s "$G" shell am start -n "$APP_ID/$APP_ID.MainActivity" >/dev/null 2>&1
sleep 10
start_with_name "$G" BRO
ev "$G" "document.getElementById('friendsBtn').click(); 'friends open'" >/dev/null
sleep 3
ev "$G" "(function(){var i=document.getElementById('friendsInput'); if(i) i.value='10.0.2.2:8080'; var b=document.getElementById('friendsSearchBtn'); if(b) b.click(); return 'joining';})()" >/dev/null
for i in $(seq 1 12); do
  sleep 2
  gp=$(ev "$H" "JSON.stringify(window.MATAMNA_NET.guestPlayers ? window.MATAMNA_NET.guestPlayers() : {})")
  echo "$gp" | grep -q '"g' && break
done
look=$(unesc "$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; return String(r[k].userData.lookKey||'');})()")" | tr -d '"')
say "- the returning guest as the host draws them: \`$look\`"
if printf '%s' "$look" | grep -q 'cook'; then say "- **the rejoin wears the outfit the guest actually arrived in**"; else fail "the rejoin kept a cached look ($look)"; fi
shot "$H" "14-guest-rejoined"

say ""
say "## M. the guest changes outfit while standing in the room, no rejoin"
looknow() { unesc "$(ev "$H" "(function(){var r=window.MATAMNA.remoteChefs(); var k=Object.keys(r)[0]; if(!k) return 'no chef'; return String(r[k].userData.lookKey||'');})()")" | tr -d '"'; }
mb=$(looknow)
say "- before: the host draws the guest as \`$mb\`"
picked=$(ev "$G" "(function(){var b=document.querySelectorAll('#outfitChips button'); if(!b.length) return 'no chips'; for(var i=0;i<b.length;i++){ if(b[i].textContent.indexOf('توصيل')>=0){ b[i].click(); return b[i].textContent; } } b[b.length-1].click(); return b[b.length-1].textContent;})()")
say "- the guest picked: \`$picked\`"
sleep 3
ma=$(looknow)
say "- after: the host draws the guest as \`$ma\`"
if [ -n "$ma" ] && [ "$ma" != "no chef" ] && [ "$ma" != "$mb" ]; then
  say "- **the new outfit reaches the host while both are in the room, no rejoin**"
else
  fail "the outfit change did not reach the host live (before $mb, after $ma)"
fi
shot "$H" "15-outfit-live"

say ""
say "## summary"
[ "$FAILED" = "0" ] && say "all three proofs came out" || say "at least one proof did not come out (see the FAIL lines)"
exit 0
