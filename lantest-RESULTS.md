# two-device LAN test (host + guest on one runner)

run: 2 · commit: 7eb1574b8188dcde5e7109790dddaa975caab214
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 21:52 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- signed with a disposable key: 4466666 bytes · sha256 1cb248b31909c900b14d6733193241b7
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on 1080: 1 · adb: device '1080' not found
- install on emulator-5558: 0 · Install command complete in 3240 ms
- screenshot: `lantest-shots/1-host-start.png`
- screenshot: `lantest-shots/2-guest-start.png`

## Does the app expose its WebView to the harness (CDP)?
- cdp returned nothing on 1080 (err: no webview devtools socket on 1080 )
- host probe: `- cdp returned nothing on 1080 (err: no webview devtools socket on 1080 )`
- **FAIL**: CDP not usable on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest-shots/3-host-gameplay.png`
- cdp returned nothing on 1080 (err: no webview devtools socket on 1080 )
- host startServer: `- cdp returned nothing on 1080 (err: no webview devtools socket on 1080 )`
- host address: `none`
- **FAIL**: host did not report a LAN address
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- guest discovery result: `- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )`
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- guest reach to `10.0.2.2:8080`: `- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )`
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- guest state: `- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )`
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- guest state: `- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )`
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- guest state: `- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )`
- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )
- guest state: `- cdp returned nothing on emulator-5558 (err: no webview devtools socket on emulator-5558 )`
