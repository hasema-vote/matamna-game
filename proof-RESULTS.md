# build 126 proof: names, walk, nothing floating (two joined emulators)

run: 1 · commit: 62200fdf9b23dcf4591c85def3f198fc5399cc02
code under test: game.js `ae67292490eb84f5` · character.js `eb68084118a0b894` · net.js `09da2e64aa53ebbf`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 17 18:29 /dev/kvm
- animateWalk in character.js: 1
- updateRemoteChefs in game.js: 1
- the join paths announce the player name: 5
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4466666 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 386 ms
- install on emulator-5558: 0 · Install command complete in 9862 ms

## names typed through the real UI, one different name per phone
- screenshot: `proof-shots/1-host-in-game.png`
- screenshot: `proof-shots/2-guest-in-game.png`
- host in the restaurant: `"play"` · guest: `"play"`

## the host opens the restaurant to the network, the guest joins by typing the address
- host server: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- bridged the host's port to the runner so the guest reaches it at 10.0.2.2:8080
- host's guest list: `"{\"g1\":{\"x\":1.8,\"z\":-1.6,\"yaw\":3.14,\"name\":\"الشيف\"}}"`
- **the guest joined the host's restaurant**

## A. the names
- the host's own guest list says: `"{\"g1\":{\"x\":1.8,\"z\":-1.6,\"yaw\":3.14,\"name\":\"الشيف\"}}"`
- **FAIL**: the host does not see the guest's name
- the guest's screen names the host: `"الشيف"`
- **FAIL**: the guest does not see the host's name

## face them at each other and take both screens
- host camera: `"{\"yaw\":3.14,\"dx\":0,\"dz\":1}"` (looking toward +z where the guest stands)
- screenshot: `proof-shots/3-host-sees-guest-name.png`
