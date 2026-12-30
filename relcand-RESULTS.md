# release candidate check (published 3.9 -> dual-signed candidate)

run: 45 · commit: 88e261bfed883e90d6c4d2c99dae2fdeaf0e2104
code under test: net.js `47ab1747c7b46a0e` · netsrv.js `836ba2b6325da0ec` · game.js `f0e29f1d8800de71`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 30 09:08 /dev/kvm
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
- emulator started (pid 3320), log /tmp/emu.log
- boot_completed after ~45s: 1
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
- storage listing: total 52 drwx------ 2 u0_a167 u0_a167 4096 2026-12-30 09:11 . drwx------ 3 u0_a167 u0_a167 4096 2026-12-30 09:11 .. -rw------- 1 u0_a167 u0_a167 1627 2026-12-30 09:13 000003.log -rw------- 1 u0_a167 u0_a167   16 2026-12-30 09:11 CURRENT -rw------- 1 u0_a167 u0_a167    0 2026-12-30 09:11 LOCK -rw----
- right after the UI save: `TESTSAVE1` count `0` · slot-key count `3`
- screenshot: `relcand-shots/8-start-after-restart.png`
- screenshot: `relcand-shots/9-slot-after-restart.png`
- after cold restart on the old-key build: `TESTSAVE1` count `0` · slot-key count `3`
- install release candidate over 3.9: Install command complete in 141 ms
- **release candidate accepted in place over 3.9**
- badge on the candidate's start screen: ``
- screenshot: `relcand-shots/10-start-after-candidate.png`
- the bridge returned an empty badge string (Arabic is dropped on that path); the start-screen screenshot 10-start-after-candidate is the check
- screenshot: `relcand-shots/10-slot-after-candidate.png`
- after the candidate install: slot-key count `3`
- **save survived the candidate install**
- installed:     versionCode=137 minSdk=23 targetSdk=35
- installed:     versionName=3.10.3

## playing three days
- screenshot: `relcand-shots/20-kitchen.png`
- start of play: ``

### day run 1
- the day ended (mode=``) after 1 steps
- end of day run 1: `` (orders 0, served 0)
- screenshot: `relcand-shots/21-day-1.png`

### day run 2
- the day ended (mode=``) after 1 steps
- end of day run 2: `` (orders 0, served 0)
- screenshot: `relcand-shots/21-day-2.png`

### day run 3
- the day ended (mode=``) after 1 steps
- end of day run 3: `` (orders 0, served 0)
- screenshot: `relcand-shots/21-day-3.png`
- after three day runs: ``
- days went ? -> ?, money ? -> ?, served total ?
- **FAIL**: the day never advanced while playing
- **FAIL**: no order was served in three days of play

## the shop screens
- openComp: ``
- screenshot: `relcand-shots/22-openComp.png`
- openInv: ``
- screenshot: `relcand-shots/22-openInv.png`
- ingredients the shop offers: ``

## the radio
- radio panel: ``
- screenshot: `relcand-shots/23-radio.png`

## the save survives a cold restart
- before the restart: ``
- after the restart:  ``
- **FAIL**: progress changed across the restart: day ?->?, money ?->?

## a friend joins the room
- host server: ``
- host urls: ``
- host base: `none`
- **FAIL**: the host never reported a server url
- screenshot: `relcand-shots/25-after-friend.png`

## summary
some release-candidate checks failed
