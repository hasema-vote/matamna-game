# build 126 proof (second pass): names, walk, nothing floating

run: 5 · commit: 16148e8ea9446f405f81cf7ddc785b7cec69b771
code under test: game.js `68d1b60d2c5427fe` · character.js `eb68084118a0b894` · net.js `09da2e64aa53ebbf`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4466666 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 402 ms
- install on emulator-5558: 0 · Install command complete in 6245 ms

## names through the game's own start screen (field filled, real button pressed)
- emulator-5556: "name set and start pressed"
- emulator-5556: "slot: كمّل"
- emulator-5556: "started"
- emulator-5558: "name set and start pressed"
- emulator-5558: "slot: كمّل"
- emulator-5558: "started"
