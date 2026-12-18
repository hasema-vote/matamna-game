# build 126 proof (second pass): names, walk, nothing floating

run: 14 · commit: d86c7dc51b517bfd700a813d8714bb0c681cd5b0
code under test: game.js `ae5da4591d8ade16` · character.js `eb68084118a0b894` · net.js `a38c2043c71c1bc1`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4470762 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
