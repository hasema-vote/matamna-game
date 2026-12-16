# two-device LAN test (host + guest on one runner)

run: 13 · commit: 07dad1df1b925a451d6669e03b93822f1fd6f8b4
code under test: net.js `4cc7f20601111560` · netsrv.js `f6c74d51459fe6f1` · game.js `9dab8f6ad4e3637b`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 23:39 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 15d670a590a73f0587e1ba3713ea4b89
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 689 ms
- install on emulator-5558: 0 · Install command complete in 10191 ms
- screenshot: `lantest9-shots/1-host-start.png`
- screenshot: `lantest9-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `5500` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 103808 @webview_devtools_remote_5500 0000000000000000: 00000002 00000000 00010000 0001 01 17439 @com.androi`
- emulator-5558 pidof: `3200` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 49277 @webview_devtools_remote_3200 0000000000000000: 00000002 00000000 00010000 0001 01 16924 @com.android`
- host probe: `"مطعمنا | object"`
- **CDP works** on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest9-shots/3-host-gameplay.png`
- host startServer: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host address: `10.0.2.16:8080`
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- cdp returned nothing on emulator-5558 (err: cdp timeout on webview_devtools_remote_3200 )
- guest discovery result: `- cdp returned nothing on emulator-5558 (err: cdp timeout on webview_devtools_remote_3200 )`
- guest reach to `10.0.2.2:8080`: `"ok:{\"ok\":true,\"name\":\"مطعم الشيف\",\"port\":8080,\"code\":null}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":893}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1476}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":993}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":605}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1468}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":767}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":662}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":727}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":700}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":707}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1007}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1105}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":853}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":972}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":584}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":907}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":767}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":1077}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":693}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":658}"`
- **FAIL**: guest never joined
- screenshot: `lantest9-shots/4-guest-in-host-restaurant.png`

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
- screenshot: `lantest9-shots/8-host-after-guest-action.png`

## Visible proof on both screens
- screenshot: `lantest9-shots/5-host-panel-with-guest.png`
- screenshot: `lantest9-shots/6-host-in-game.png`
- screenshot: `lantest9-shots/7-guest-in-game.png`

## Reconnect: kill the guest app, reopen, join again
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":856,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":1557,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":637,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":729,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":582,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":630,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":615,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":617,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":595,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":638,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":458,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":558,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":787,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":728,\"entered\":true}"` · host guests: `"1"`
- guest after reconnect: `"{\"mode\":\"client\",\"rtt\":479,\"entered\":true}"` · host guests: `"1"`
- **FAIL**: reconnect failed
- screenshot: `lantest9-shots/8-guest-reconnected.png`

## summary
two-device LAN test had failures
