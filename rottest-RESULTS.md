# rot-test results (disposable keys only, no production material)

run: 3 · commit: aa1009becac62df21f3052434faa4b0093e13bbb · app id: `com.hasema.rottest` · build-tools: `/usr/local/lib/android/sdk/build-tools/37.0.0`

code under test: net.js sha256 `cc53270c3979a267` · netsrv.js sha256 `ce4d117bf4c06bde` · game.js sha256 `3cae45c9f54184a6`

## Phase 0 — disposable signing keys
- lineage created (1908 bytes)
- `appA.apk` built (4466666 bytes)
- `appAB.apk` built (4470762 bytes)
```
V3.0 Signer: certificate SHA-256 digest: 06a20f3a46d04381fc2a54c05279e804552f7214bcf0c9a2a3d61c9694e0feb8
V3.0 Signer: certificate SHA-256 digest: 381b9385c83db4365d1dfe59183d8c2c46e90af1559dd641622f2629ef88c488
```
## Phase -1 — SDK / emulator availability
- licenses: Accept? (y/N): All SDK package licenses accepted  
- sdkmanager exit: 0
- sdkmanager tail: 
- emulator binary: present (/usr/local/lib/android/sdk/emulator/emulator)
- system images: android-30 android-33 
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 15 18:28 /dev/kvm
- adb: /usr/local/lib/android/sdk/platform-tools/adb · avdmanager: /usr/local/lib/android/sdk/cmdline-tools/latest/bin/avdmanager · sdkmanager: /usr/local/lib/android/sdk/cmdline-tools/latest/bin/sdkmanager
- cmdline-tools dirs: latest 
- platform-tools: NOTICE.txt adb etc1tool fastboot 
- sdk.log bytes: 49898
- AVD create log:
```
Loading local repository...                                                     [=========                              ] 25% Loading local repository...       Auto-selecting single ABI x86_64
avd-create-exit=0 args=avd:t33 img:system-images;android-33;google_apis;x86_64
```
