# narrow Android diagnostic (single emulator, disposable keys only)

run: 9 · commit: 2b2f649034c8adb192b761e97fd9be1f187fd107
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 08:29 /dev/kvm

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
- emulator started (pid 3441), log /tmp/emu.log
- boot_completed after ~45s: 1
- **emulator booted** (API 30, headless)
- install v1 (disposable key A): 0 · Install command complete in 4329 ms
- screenshot: `rottest-shots/1-start-screen.png`
- screen size (landscape): 2340x1080
- screenshot: `rottest-shots/2-slot-screen.png`
- screenshot: `rottest-shots/3-name-field-focused.png`
- screenshot: `rottest-shots/4-name-typed.png`
- screenshot: `rottest-shots/5-name-ready.png`
- screenshot: `rottest-shots/6-after-start-new.png`
- screenshot: `rottest-shots/7-gameplay.png`
- app data files: ./cache/WebView/Crashpad/settings.dat ./cache/WebView/Default/HTTP Cache/Code Cache/js/index ./cache/WebView/Default/HTTP Cache/Code Cache/js/index-dir/the-real-index ./cache/WebView/Default/HTTP Cache/Code Cache/js/5233b2badcc3725e_0 ./cache/WebView/Default/HTTP Cache/Code Cache/js/9bc84deec61acd0c_0 ./cache/WebView/Default/HTTP Cache/Code Cache/js/e27f68cc99f715bc_0 ./cache/WebView/Default/HTTP 
- right after the UI save: `TESTSAVE1` count `0` · control key `matamna_active_slot` count `0`
- screenshot: `rottest-shots/8-start-after-restart.png`
- screenshot: `rottest-shots/9-slot-screen-after-restart.png`
- after cold restart: `TESTSAVE1` count `0` (screenshot 9 is the game reading its own save)
- **STOP**: save not found in app data after the restart, so retention cannot be classified

## summary
stopped before update: save not verifiable
