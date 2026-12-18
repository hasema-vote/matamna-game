# release candidate check (published 3.9 -> dual-signed candidate)

run: 18 · commit: db04159ecf8085c558a8b24dbe05c1f7c31de690
code under test: net.js `a226dec5761b8107` · netsrv.js `b272798aa75094c3` · game.js `21b7083a5560baf4`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 18 09:46 /dev/kvm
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
- emulator started (pid 3239), log /tmp/emu.log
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
- storage listing: total 52 drwx------ 2 u0_a167 u0_a167 4096 2026-12-18 09:49 . drwx------ 3 u0_a167 u0_a167 4096 2026-12-18 09:49 .. -rw------- 1 u0_a167 u0_a167 1572 2026-12-18 09:51 000003.log -rw------- 1 u0_a167 u0_a167   16 2026-12-18 09:49 CURRENT -rw------- 1 u0_a167 u0_a167    0 2026-12-18 09:49 LOCK -rw----
- right after the UI save: `TESTSAVE1` count `0` · slot-key count `3`
- screenshot: `relcand-shots/8-start-after-restart.png`
- screenshot: `relcand-shots/9-slot-after-restart.png`
- after cold restart on the old-key build: `TESTSAVE1` count `0` · slot-key count `3`
- install release candidate over 3.9: Install command complete in 199 ms
- **release candidate accepted in place over 3.9**
- badge on the candidate's start screen: ``
- screenshot: `relcand-shots/10-start-after-candidate.png`
- the bridge returned an empty badge string (Arabic is dropped on that path); the start-screen screenshot 10-start-after-candidate is the check
- screenshot: `relcand-shots/10-slot-after-candidate.png`
- after the candidate install: slot-key count `3`
- **save survived the candidate install**
- installed:     versionCode=127 minSdk=23 targetSdk=35
- installed:     versionName=3.9.5

## summary
