# two-device LAN test (host + guest on one runner)

run: 11 · commit: 6cef3d518dae6a66cc72dabb5f7783448eedef20
code under test: net.js `4cc7f20601111560` · netsrv.js `f6c74d51459fe6f1` · game.js `9dab8f6ad4e3637b`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 23:14 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 0e9b4431f3a9d8fe90ce3d61b9b99bdd
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 774 ms
- install on emulator-5558: 0 · Install command complete in 11437 ms
- screenshot: `lantest8-shots/1-host-start.png`
- screenshot: `lantest8-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `5989` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 17228 @com.android.internal.os.WebViewZygoteInit/ea6a7523-9bc0-49e7-ad9d-25ea81428cd1 0000000000000000: 000`
- emulator-5558 pidof: `2918` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 17556 @com.android.internal.os.WebViewZygoteInit/13f0c155-2a4f-44ca-8189-a24807e12bd9 0000000000000000: 000`
- host probe: `"مطعمنا | object"`
- **CDP works** on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest8-shots/3-host-gameplay.png`
- host startServer: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host address: `10.0.2.16:8080`
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- cdp returned nothing on emulator-5558 (err: cdp timeout on webview_devtools_remote_2918 )
- guest discovery result: `- cdp returned nothing on emulator-5558 (err: cdp timeout on webview_devtools_remote_2918 )`
- guest reach to `10.0.2.2:8080`: `"ok:{\"ok\":true,\"name\":\"مطعم الشيف\",\"port\":8080,\"code\":null}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1192}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1192}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1251}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":698}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1336}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":944}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":660}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":860}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":637}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":600}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":957}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1280}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":778}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":715}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1006}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1179}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":675}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":540}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":649}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1081}"`
- **FAIL**: guest never joined
- screenshot: `lantest8-shots/4-guest-in-host-restaurant.png`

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
- screenshot: `lantest8-shots/8-host-after-guest-action.png`

## Visible proof on both screens
- screenshot: `lantest8-shots/5-host-panel-with-guest.png`
- screenshot: `lantest8-shots/6-host-in-game.png`
- screenshot: `lantest8-shots/7-guest-in-game.png`

## Reconnect: kill the guest app, reopen, join again
- **FAIL**: reconnect failed
- screenshot: `lantest8-shots/8-guest-reconnected.png`

## summary
two-device LAN test had failures
