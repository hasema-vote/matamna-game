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
