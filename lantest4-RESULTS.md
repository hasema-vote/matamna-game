# two-device LAN test (host + guest on one runner)

run: 7 · commit: daee6bfa0b157fb305cf3b7e39c75c10ca245de3
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 22:38 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 6c8a58755ec8b30dd248b939a487f72e
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 605 ms
- install on emulator-5558: 0 · Install command complete in 2991 ms
- screenshot: `lantest4-shots/1-host-start.png`
- screenshot: `lantest4-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `5723` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 122858 @webview_devtools_remote_5723 0000000000000000: 00000002 00000000 00010000 0001 01 17607 @com.androi`
- emulator-5558 pidof: `3049` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 49100 @webview_devtools_remote_3049 0000000000000000: 00000002 00000000 00010000 0001 01 17008 @com.android`
- host probe: `"مطعمنا | object"`
- **CDP works** on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest4-shots/3-host-gameplay.png`
- host startServer: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host address: `10.0.2.16:8080`
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- guest discovery result: `"{\"why\":\"ok\",\"list\":[]}"`
- guest reach to `10.0.2.2:8080`: `"ok:{\"ok\":true,\"name\":\"مطعم الشيف\",\"port\":8080,\"code\":null}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":null,\"connect\":null,\"rtt\":0}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":448}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":714}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":723}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":747}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":958}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":525}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":725}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":676}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1095}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":918}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":538}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":710}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":856}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":648}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":902}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":783}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1137}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":955}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":860}"`
- **FAIL**: guest never joined
- screenshot: `lantest4-shots/4-guest-in-host-restaurant.png`

## Both sides: does each one see the other?
- host's LAN guest list: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"الشيف\"}}"`
- **host sees the guest**
- after the guest moved, host sees: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"الشيف\"}}"`
- **FAIL**: host did not receive the guest's position
- chefs the guest can see: `"[{\"k\":\"host\",\"x\":0,\"z\":-3.6}]"`
- **FAIL**: guest did not receive the host's position

## Visible proof on both screens
- screenshot: `lantest4-shots/5-host-panel-with-guest.png`
- screenshot: `lantest4-shots/6-host-in-game.png`
- screenshot: `lantest4-shots/7-guest-in-game.png`

## Reconnect: kill the guest app, reopen, join again
- **FAIL**: reconnect failed
- screenshot: `lantest4-shots/8-guest-reconnected.png`

## summary
two-device LAN test had failures
