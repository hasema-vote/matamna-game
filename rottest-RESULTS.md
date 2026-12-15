# narrow Android diagnostic (single emulator, disposable keys only)

run: 5 · commit: adc283abbb8872a73204c46c900cf9d6056d5893
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 15 20:54 /dev/kvm

## Phase 0 - disposable keys (in-runner only)
- lineage: created · appA: ok · appAB: ok
- sdkmanager exit: 0 · log bytes: 31835
- emulator binary: present
- image dir: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64
- avd create exit: 0 · Loading local repository...                                                     [=========                              ] 25% Loading local repository...       Auto-selecting single ABI x86_64 
- emulator started (pid 3547), log /tmp/emu.log
