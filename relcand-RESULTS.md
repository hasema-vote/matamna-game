# release candidate check (published 3.9 -> dual-signed candidate)

run: 35 · commit: 9a445666e588f87f40486307961da2f1069f28e0
code under test: net.js `47ab1747c7b46a0e` · netsrv.js `85286da7d15b5bba` · game.js `3bd9da69df13a5d9`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 21 17:02 /dev/kvm
- apks: installed-base=ok release-candidate=ok

- sdkmanager exit: 1 · log bytes: 2395
- emulator binary: MISSING
- image dir: MISSING

## AVD location
- HOME=`/home/runner` · ANDROID_AVD_HOME=`/home/runner/.android/avd` · ANDROID_SDK_HOME=`unset` · ANDROID_SDK_ROOT=`/usr/local/lib/android/sdk`
- avd create exit: 1
- create log: 
- files in AVD home: 
- emulator -list-avds: `relcand-run.sh: line 63: /usr/local/lib/android/sdk/emulator/emulator: No such file or directory `
- **FAIL**: emulator cannot see the AVD we just created (list-avds above)
- avdmanager list avd: Available Android Virtual Devices: 

## summary
stopped before boot: AVD not visible to the emulator
