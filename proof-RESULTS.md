# build 126 proof (second pass): names, walk, nothing floating

run: 11 · commit: dd7eead6d95c3ffaa58bcdde71f453ffa709209f
code under test: game.js `3af1cfc9a1980303` · character.js `eb68084118a0b894` · net.js `a226dec5761b8107`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4466666 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 1233 ms
- install on emulator-5558: 0 · Install command complete in 12591 ms

## names through the game's own start screen (field filled, real button pressed)
- emulator-5556: "name set and start pressed"
- emulator-5556: "slot: كمّل"
- emulator-5556: "started"
- the guest runs portrait like his phone: `Physical size: 1080x2340
Override size: 720x1600`
- emulator-5558: "name set and start pressed"
- emulator-5558: "slot: كمّل"
