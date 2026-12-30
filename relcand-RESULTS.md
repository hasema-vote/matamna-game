# release candidate check (published 3.9 -> dual-signed candidate)

run: 50 · commit: 78a8c5aec26c4832ce79092f024809c3b3b026e6
code under test: net.js `47ab1747c7b46a0e` · netsrv.js `836ba2b6325da0ec` · game.js `fd1e89207e6fe0ca`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 30 11:20 /dev/kvm
- apks: installed-base=ok release-candidate=ok

- sdkmanager exit: 0 · log bytes: 31835
- emulator binary: present
- image dir: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## AVD location
- HOME=`/home/runner` · ANDROID_AVD_HOME=`/home/runner/.android/avd` · ANDROID_SDK_HOME=`unset` · ANDROID_SDK_ROOT=`/usr/local/lib/android/sdk`
- avd create exit: 0
- create log: 
- files in AVD home: narrow30.avd narrow30.ini 
- emulator -list-avds: `narrow30 `
- **emulator lists narrow30** — same effective environment, safe to boot
- emulator started (pid 3400), log /tmp/emu.log
- boot_completed after ~75s: 1
- **emulator booted** (API 30, headless)
- install the published 3.9 (what players have): 0 · Success
- screenshot: `relcand-shots/1-start-screen.png`
- screen size (landscape): 2340x1080
- screenshot: `relcand-shots/2-slot-screen.png`
- screenshot: `relcand-shots/3-name-field-focused.png`
- screenshot: `relcand-shots/4-name-typed.png`
- screenshot: `relcand-shots/5-name-ready.png`
- screenshot: `relcand-shots/6-after-start-new.png`
- screenshot: `relcand-shots/7-gameplay.png`
- storage listing: total 52 drwx------ 2 u0_a167 u0_a167 4096 2026-12-30 11:23 . drwx------ 3 u0_a167 u0_a167 4096 2026-12-30 11:23 .. -rw------- 1 u0_a167 u0_a167 1572 2026-12-30 11:26 000003.log -rw------- 1 u0_a167 u0_a167   16 2026-12-30 11:23 CURRENT -rw------- 1 u0_a167 u0_a167    0 2026-12-30 11:23 LOCK -rw----
- right after the UI save: `TESTSAVE1` count `0` · slot-key count `3`
- screenshot: `relcand-shots/8-start-after-restart.png`
- screenshot: `relcand-shots/9-slot-after-restart.png`
- after cold restart on the old-key build: `TESTSAVE1` count `0` · slot-key count `3`
- install release candidate over 3.9: Install command complete in 183 ms
- **release candidate accepted in place over 3.9**
- badge on the candidate's start screen: `no webview devtools socket on emulator-5554 (adb ok)`
- screenshot: `relcand-shots/10-start-after-candidate.png`
- **FAIL**: the badge reads 'no webview devtools socket on emulator-5554 (adb ok)' but the build is 3.11.1
- screenshot: `relcand-shots/10-slot-after-candidate.png`
- after the candidate install: slot-key count `3`
- **save survived the candidate install**
- installed:     versionCode=138 minSdk=23 targetSdk=35
- installed:     versionName=3.11.1

## playing three days
- unix socket list (first lines): `Num       RefCount Protocol Flags    Type St Inode Path 0000000000000000: 00000002 00000000 00010000 0001 01 177261 @webview_devtools_remote_6865 `
- webview sockets: `webview_devtools_remote_6865 `
- bridge probe: `no webview devtools socket on emulator-5554 (adb ok)`
- screenshot: `relcand-shots/19-slots.png`
- screenshot: `relcand-shots/20-kitchen.png`
- after entering: `no webview devtools socket on emulator-5554 (adb ok)`
- start of play: `no webview devtools socket on emulator-5554 (adb ok)`

### day run 1
- the day ended (mode=``) after 1 steps
- end of day run 1: `no webview devtools socket on emulator-5554 (adb ok)` (orders 0, served 0)
- screenshot: `relcand-shots/21-day-1.png`

### day run 2
- the day ended (mode=``) after 1 steps
- end of day run 2: `no webview devtools socket on emulator-5554 (adb ok)` (orders 0, served 0)
- screenshot: `relcand-shots/21-day-2.png`

### day run 3
- the day ended (mode=``) after 1 steps
- end of day run 3: `no webview devtools socket on emulator-5554 (adb ok)` (orders 0, served 0)
- screenshot: `relcand-shots/21-day-3.png`
- after three day runs: `no webview devtools socket on emulator-5554 (adb ok)`
- days went ? -> ?, money ? -> ?, served total ?
- **FAIL**: the day never advanced while playing
- **FAIL**: no order was served in three days of play

## the shop screens
- openComp: `no webview devtools socket on emulator-5554 (adb ok)`
- screenshot: `relcand-shots/22-openComp.png`
- openInv: `no webview devtools socket on emulator-5554 (adb ok)`
- screenshot: `relcand-shots/22-openInv.png`
- ingredients the shop offers: `no webview devtools socket on emulator-5554 (adb ok)`

## the radio
- radio panel: `no webview devtools socket on emulator-5554 (adb ok)`
- screenshot: `relcand-shots/23-radio.png`

## the save survives a cold restart
- before the restart: `no webview devtools socket on emulator-5554 (adb ok)`
- after the restart:  `no webview devtools socket on emulator-5554 (adb ok)`
- **FAIL**: progress changed across the restart: day ?->?, money ?->?

## a friend joins the room
- host server: `no webview devtools socket on emulator-5554 (adb ok)`
- host urls: `no webview devtools socket on emulator-5554 (adb ok)`
- host base: `none`
- **FAIL**: the host never reported a server url
- screenshot: `relcand-shots/25-after-friend.png`

## summary
some release-candidate checks failed
