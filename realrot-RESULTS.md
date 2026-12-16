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
