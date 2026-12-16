# narrow Android diagnostic (single emulator, disposable keys only)

run: 10 · commit: ee412063caa017a82d983fff0280d566cda5b09f
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 08:46 /dev/kvm

## Phase 0 - disposable keys (in-runner only)
- lineage: created · appA: ok · appAB: ok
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
- emulator started (pid 3220), log /tmp/emu.log
- boot_completed after ~45s: 1
- **emulator booted** (API 30, headless)
- install v1 (disposable key A): 0 · Install command complete in 590 ms
- screenshot: `rottest-shots/1-start-screen.png`
- screen size (landscape): 2340x1080
- screenshot: `rottest-shots/2-slot-screen.png`
- screenshot: `rottest-shots/3-name-field-focused.png`
- screenshot: `rottest-shots/4-name-typed.png`
- screenshot: `rottest-shots/5-name-ready.png`
- screenshot: `rottest-shots/6-after-start-new.png`
- screenshot: `rottest-shots/7-gameplay.png`
- storage listing: total 52 drwx------ 2 u0_a167 u0_a167 4096 2026-12-16 08:49 . drwx------ 3 u0_a167 u0_a167 4096 2026-12-16 08:49 .. -rw------- 1 u0_a167 u0_a167 1627 2026-12-16 08:51 000003.log -rw------- 1 u0_a167 u0_a167   16 2026-12-16 08:49 CURRENT -rw------- 1 u0_a167 u0_a167    0 2026-12-16 08:49 LOCK -rw----
- right after the UI save: `TESTSAVE1` count `0` · slot-key count `3`
- screenshot: `rottest-shots/8-start-after-restart.png`
- screenshot: `rottest-shots/9-slot-screen-after-restart.png`
- after cold restart: `TESTSAVE1` count `0` · slot-key count `3` (screenshot 9 is the game reading its own save)
- **STOP**: save not found in app data after the restart, so retention cannot be classified

## summary
stopped before update: save not verifiable
