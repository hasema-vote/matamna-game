# two-device LAN test (host + guest on one runner)

run: 9 · commit: 411809192e134c795cca14035fa41a5d01fc7642
code under test: net.js `c2f78ae29b4d6387` · netsrv.js `f73256caec41efae` · game.js `f331fa4c67e29089`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 23:02 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 d5a9b3312e933dcd5e7888a4cf0611a2
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 385 ms
- install on emulator-5558: 0 · Install command complete in 8618 ms
- screenshot: `lantest6-shots/1-host-start.png`
- screenshot: `lantest6-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `5462` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 111594 @webview_devtools_remote_5462 0000000000000000: 00000002 00000000 00010000 0001 01 16272 @com.androi`
- emulator-5558 pidof: `2955` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 17647 @com.android.internal.os.WebViewZygoteInit/4d5bde1d-8e33-4d39-bfeb-181ffedc862e 0000000000000000: 000`
- host probe: `"مطعمنا | object"`
- **CDP works** on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest6-shots/3-host-gameplay.png`
- host startServer: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host address: `10.0.2.16:8080`
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- guest discovery result: `"{\"why\":\"ok\",\"list\":[]}"`
- guest reach to `10.0.2.2:8080`: `"ok:{\"ok\":true,\"name\":\"مطعم الشيف\",\"port\":8080,\"code\":null}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":456}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":2369}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":588}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":523}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1003}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":547}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":437}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":579}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":561}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":558}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":957}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":472}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":432}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":678}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":433}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":476}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":591}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":535}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":456}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":465}"`
- **FAIL**: guest never joined
- screenshot: `lantest6-shots/4-guest-in-host-restaurant.png`

## Both sides: does each one see the other?
- host's LAN guest list: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"الشيف\"}}"`
- **host sees the guest**
- after the guest moved, host sees: `"{\"g1\":{\"x\":5.25,\"z\":-3.5,\"yaw\":3.14,\"name\":\"الشيف\"}}"`
- **guest movement reached the host**
- chefs the guest can see: `"[{\"k\":\"host\",\"x\":-4.75,\"z\":6.5}]"`
- **host movement reached the guest (a second chef is on the guest's screen)**

## A guest action actually runs on the host
- host stains before the guest acts: `"1"`
- host stains after the guest acted: `"0"`
- **the guest's action changed the host's world (the stain was cleaned by the guest's tap)**
- screenshot: `lantest6-shots/8-host-after-guest-action.png`

## Visible proof on both screens
- screenshot: `lantest6-shots/5-host-panel-with-guest.png`
- screenshot: `lantest6-shots/6-host-in-game.png`
- screenshot: `lantest6-shots/7-guest-in-game.png`

## Reconnect: kill the guest app, reopen, join again
- **FAIL**: reconnect failed
- screenshot: `lantest6-shots/8-guest-reconnected.png`

## summary
two-device LAN test had failures
