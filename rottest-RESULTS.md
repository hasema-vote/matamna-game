# narrow Android diagnostic (single emulator, disposable keys only)

run: 7 · commit: 9ac4659cd8630d02518c472c2d99e397c036f141
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 08:06 /dev/kvm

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
- emulator started (pid 3319), log /tmp/emu.log
- boot_completed after ~45s: 1
- **emulator booted** (API 30, headless)
- install v1 (disposable key A): 0 · Install command complete in 1889 ms
- screenshot: `rottest-shots/1-start-screen.png`
- screen size (landscape): 2340x1080
- tap name field at (1986,306), type TESTSAVE1, tap start at (1986,388)
- screenshot: `rottest-shots/2-after-start-tap.png`
- app_webview files: app_webview: Default pref_store variations_seed_new variations_stamp webview_data.lock  app_webview/Default: Cookies Cookies-journal GPUCache IndexedDB Local Storage QuotaManager QuotaManager-journal Web Data Web Data-journal blob_storage  
- synthetic name `TESTSAVE1` found in app data right after the UI save: `0`
- after cold restart (force-stop + relaunch): `0`
- screenshot: `rottest-shots/3-after-cold-restart.png`
- **STOP**: no verifiable save in app data, so retention cannot be classified

## summary
stopped before update: save not verifiable
