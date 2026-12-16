# real rotation diagnostic (real package, real old key, rotation-signed update)

run: 5 · commit: 261ec908974642a405fc0bac02a180c18a822588
code under test: net.js `7851ca240b182144` · netsrv.js `959b2cebce5a4241` · game.js `e8a34be4986b3adb`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 10:26 /dev/kvm
- apks: old=ok rot=ok new=ok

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
- emulator started (pid 3768), log /tmp/emu.log
- boot_completed after ~60s: 1
- **emulator booted** (API 30, headless)
- install old-key build: 0 · Install command complete in 1619 ms
- screenshot: `realrot-shots/1-start-screen.png`
- screen size (landscape): 2340x1080
- screenshot: `realrot-shots/2-slot-screen.png`
- screenshot: `realrot-shots/3-name-field-focused.png`
- screenshot: `realrot-shots/4-name-typed.png`
- screenshot: `realrot-shots/5-name-ready.png`
- screenshot: `realrot-shots/6-after-start-new.png`
- screenshot: `realrot-shots/7-gameplay.png`
- storage listing: total 52 drwx------ 2 u0_a167 u0_a167 4096 2026-12-16 10:30 . drwx------ 3 u0_a167 u0_a167 4096 2026-12-16 10:30 .. -rw------- 1 u0_a167 u0_a167 1627 2026-12-16 10:32 000003.log -rw------- 1 u0_a167 u0_a167   16 2026-12-16 10:30 CURRENT -rw------- 1 u0_a167 u0_a167    0 2026-12-16 10:30 LOCK -rw----
- right after the UI save: `TESTSAVE1` count `0` · slot-key count `3`
- screenshot: `realrot-shots/8-start-after-restart.png`
- screenshot: `realrot-shots/9-slot-after-restart.png`
- after cold restart on the old-key build: `TESTSAVE1` count `0` · slot-key count `3`
- update 1 (old + new with rotation lineage): Success
- **update 1 accepted in place**
- screenshot: `realrot-shots/10-slot-after-rotation-update.png`
- after update 1: slot-key count `3`
- **save survived the rotation update**
- update 2 (new key only): Install command complete in 175 ms
- **update 2 accepted in place**
- screenshot: `realrot-shots/11-slot-after-newkey-update.png`
- after update 2: slot-key count `3`
- **save survived the new-key-only update**

## summary
