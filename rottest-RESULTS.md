# narrow Android diagnostic (single emulator, disposable keys only)

run: 5 · commit: adc283abbb8872a73204c46c900cf9d6056d5893
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
tools: adb=`/usr/local/lib/android/sdk/platform-tools/adb` avdmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager` sdkmanager=`/usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 15 20:54 /dev/kvm

## Phase 0 - disposable keys (in-runner only)
- lineage: created · appA: ok · appAB: ok
