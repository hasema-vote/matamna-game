# narrow Android diagnostic (single emulator, disposable keys only)

run: 11 · commit: f6d57927c8bb1b5dbf0805c0e7479e973fcedddc
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 09:00 /dev/kvm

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
- emulator started (pid 3210), log /tmp/emu.log
- boot_completed after ~45s: 1
- **emulator booted** (API 30, headless)
- install v1 (disposable key A): 0 · Install command complete in 1896 ms
- screenshot: `rottest-shots/1-start-screen.png`
- screen size (landscape): 2340x1080
- screenshot: `rottest-shots/2-slot-screen.png`
- screenshot: `rottest-shots/3-name-field-focused.png`
- screenshot: `rottest-shots/4-name-typed.png`
- screenshot: `rottest-shots/5-name-ready.png`
- screenshot: `rottest-shots/6-after-start-new.png`
- screenshot: `rottest-shots/7-gameplay.png`
- storage listing: total 52 drwx------ 2 u0_a167 u0_a167 4096 2026-12-16 09:03 . drwx------ 3 u0_a167 u0_a167 4096 2026-12-16 09:03 .. -rw------- 1 u0_a167 u0_a167 1572 2026-12-16 09:05 000003.log -rw------- 1 u0_a167 u0_a167   16 2026-12-16 09:03 CURRENT -rw------- 1 u0_a167 u0_a167    0 2026-12-16 09:03 LOCK -rw----
- right after the UI save: `TESTSAVE1` count `0` · slot-key count `3`
- screenshot: `rottest-shots/8-start-after-restart.png`
- screenshot: `rottest-shots/9-slot-screen-after-restart.png`
- after cold restart: `TESTSAVE1` count `0` · slot-key count `3` (screenshot 9 is the game reading its own save)
- update install (rotation-signed): Success
- **in-place update accepted**
- screenshot: `rottest-shots/10-slot-screen-after-update.png`
- after the rotation update + relaunch: `TESTSAVE1` count `0` (before update: `0`)
- after the update: slot-key count `3`
- **save survived the in-place update**

## summary
all narrow checks passed
