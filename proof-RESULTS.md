# build 126 proof (second pass): names, walk, nothing floating

run: 23 · commit: c39335f934e6b5a883e7f0051a15da6b750c2dc0
code under test: game.js `ae5da4591d8ade16` · character.js `eb68084118a0b894` · net.js `a38c2043c71c1bc1`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4470762 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 459 ms
- install on emulator-5558: 0 · Install command complete in 8831 ms

## names through the game's own start screen (field filled, real button pressed)
- emulator-5556: "name set and start pressed"
- emulator-5556: saved name `MIZO`
- emulator-5556: "slot: كمّل"
- emulator-5556: "started"
- the guest runs portrait like his phone: `Physical size: 1080x2340
Override size: 720x1600`
- emulator-5558: "name set and start pressed"
- emulator-5558: saved name `BRO`
- emulator-5558: "slot: كمّل"
- emulator-5558: "started"
