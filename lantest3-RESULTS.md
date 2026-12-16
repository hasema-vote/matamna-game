# two-device LAN test (host + guest on one runner)

run: 6 · commit: 4ca06b5ca58771224849f1513c67a6ff8137bc05
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 22:29 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- signed with a disposable key: 4466666 bytes · sha256 786f13d50c34c8b5c042b04f90f8261e
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 712 ms
- install on emulator-5558: 0 · Install command complete in 9402 ms
- screenshot: `lantest3-shots/1-host-start.png`
- screenshot: `lantest3-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `5598` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 118461 @webview_devtools_remote_5598 0000000000000000: 00000002 00000000 00010000 0001 01 16818 @com.androi`
- emulator-5558 pidof: `3103` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 16202 @com.android.internal.os.WebViewZygoteInit/2ad62be7-624b-4ae1-b9bb-84b5727a0ef1 0000000000000000: 000`
- host probe: `"مطعمنا | object"`
- **CDP works** on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest3-shots/3-host-gameplay.png`
- host startServer: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host address: `none`
- **FAIL**: host did not report a LAN address
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- guest discovery result: `"{\"why\":\"ok\",\"list\":[]}"`
- guest reach to `10.0.2.2:8080`: `"ok:{\"ok\":true,\"name\":\"مطعم الشيف\",\"port\":8080,\"code\":null}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":0}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":1333}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":508}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":1943}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":904}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":600}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":502}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":1009}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":557}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":663}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":653}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":553}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":634}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":648}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":863}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":488}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":899}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":690}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":733}"`
- guest state: `"{\"mode\":\"client\",\"joined\":null,\"rtt\":623}"`
- **FAIL**: guest never joined
- screenshot: `lantest3-shots/4-guest-in-host-restaurant.png`

## Both sides: does each one see the other?
- host sees guests: `"[]"`
- **FAIL**: host sees no guest
- after the guest moved, host sees: `"[]"`
- **FAIL**: host did not receive the guest's position
- guest's snapshot players: `"{\"local\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"الشيف\",\"color\":\"#f6f3ea\",\"carrying\":null}}"`
- **FAIL**: guest did not receive the host's position

## Visible proof on both screens
- screenshot: `lantest3-shots/5-host-panel-with-guest.png`
- screenshot: `lantest3-shots/6-host-in-game.png`
- screenshot: `lantest3-shots/7-guest-in-game.png`

## Reconnect: kill the guest app, reopen, join again
- **FAIL**: reconnect failed
- screenshot: `lantest3-shots/8-guest-reconnected.png`

## summary
two-device LAN test had failures
