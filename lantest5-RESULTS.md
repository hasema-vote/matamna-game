# two-device LAN test (host + guest on one runner)

run: 8 · commit: e0c3e05391af782fded171cd647f335aa011eb2f
code under test: net.js `c2f78ae29b4d6387` · netsrv.js `f73256caec41efae` · game.js `f331fa4c67e29089`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 22:51 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 250087e2bae7ae568831f6e21f686833
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 325 ms
- install on emulator-5558: 0 · Install command complete in 6908 ms
- screenshot: `lantest5-shots/1-host-start.png`
- screenshot: `lantest5-shots/2-guest-start.png`

## Harness access to the running app (CDP)
- emulator-5556 pidof: `5407` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5556 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 112561 @webview_devtools_remote_5407 0000000000000000: 00000002 00000000 00010000 0001 01 16019 @com.androi`
- emulator-5558 pidof: `2843` · debuggable: `    flags=[ DEBUGGABLE HAS_CODE ALLOW_CL`
- emulator-5558 devtools sockets: `1` · webview entries: `0000000000000000: 00000002 00000000 00010000 0001 01 43627 @webview_devtools_remote_2843 0000000000000000: 00000002 00000000 00010000 0001 01 17706 @com.android`
- host probe: `"مطعمنا | object"`
- **CDP works** on the host

## Host: get into the restaurant, then open it to the network
- screenshot: `lantest5-shots/3-host-gameplay.png`
- host startServer: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host address: `10.0.2.16:8080`
- bridged the host port to this runner: adb forward tcp:8080 tcp:8080 (the guest reaches it at 10.0.2.2:8080)

## Guest: the game's own discovery, then join
- guest discovery result: `"{\"why\":\"ok\",\"list\":[{\"name\":\"مطعم الشيف\",\"addr\":\"10.0.2.2:8080\"},{\"name\":\"مطعم الشيف\",\"addr\":\"10.0.2.16:8080\"}]}"`
- guest reach to `10.0.2.2:8080`: `"ok:{\"ok\":true,\"name\":\"مطعم الشيف\",\"port\":8080,\"code\":null}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":364}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":364}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":404}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":502}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":550}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":580}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":704}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":498}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":590}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":688}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":582}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":993}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":524}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":515}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":696}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":468}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":487}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":652}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":798}"`
- guest state: `"{\"mode\":\"client\",\"joinHost\":\"الشيف\",\"connect\":null,\"rtt\":563}"`
