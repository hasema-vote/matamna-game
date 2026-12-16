# two-device LAN test (host + guest on one runner)

run: 3 · commit: c2050566f3bc6359e691895c94774740c505fe09
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 22:09 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- signed with a disposable key: 4466666 bytes · sha256 87dd92a64aeef1c3630d95d35b00aae1
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 466 ms
- install on emulator-5558: 0 · Install command complete in 7968 ms
- screenshot: `lantest-shots/1-host-start.png`
- screenshot: `lantest-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `6032` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 135813 @webview_devtools_remote_6032 0000000000000000: 00000002 00000000 00010000 0001 01 16973 @com.androi`
- emulator-5558 pidof: `2808` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 17398 @com.android.internal.os.WebViewZygoteInit/8dd80e9a-f122-45fe-9919-bdc1d21d570e 0000000000000000: 000`
- cdp returned nothing on emulator-5556 (err: no webview devtools socket on emulator-5556 )
- host probe: `- cdp returned nothing on emulator-5556 (err: no webview devtools socket on emulator-5556 )`
- **FAIL**: CDP not usable on the host

## Host: get into the restaurant, then open it to the network
