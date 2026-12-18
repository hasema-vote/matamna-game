# build 126 proof (second pass): names, walk, nothing floating

run: 9 · commit: 8fe8a81a1c138ed77971a8a28e0d6bfdb30def05
code under test: game.js `723329fd1d871984` · character.js `eb68084118a0b894` · net.js `a226dec5761b8107`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4466666 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 822 ms
- install on emulator-5558: 0 · Install command complete in 4841 ms

## names through the game's own start screen (field filled, real button pressed)
- emulator-5556: "name set and start pressed"
- emulator-5556: "slot: كمّل"
- emulator-5556: "started"
- emulator-5558: "name set and start pressed"
- emulator-5558: "slot: كمّل"
- emulator-5558: "started"
- host's own saved name: `"{\"active\":\"0\",\"names\":{\"matamna_slot1\":\"MIZO\"}}"`
- guest's own saved name: `"{\"active\":\"0\",\"names\":{\"matamna_slot1\":\"BRO\"}}"`
- host mode: `"play"` · guest mode: `"play"`
- screenshot: `proof-shots/1-host-in-game.png`
- screenshot: `proof-shots/2-guest-in-game.png`

## the host opens the restaurant, the guest joins from the friends screen
- host server: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host's guest list: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\"}}"`
- **the guest joined the host's restaurant**

## S. where the guest lands, and whether they can move
- the guest spawned at: `"{"x":1.6,"z":-3.6,"yaw":3.14}"`
- screenshot: `proof-shots/8-guest-spawn.png`
- guest framebuffer: `2340x1080`
- the on-screen stick rect: `918,-67,851,393`
- pushing the stick at `187,842` (bottom-left) toward `327,842`
- now the guest stands at: `"{"x":1.6,"z":-3.6,"yaw":3.14}"`
- pushing the stick at `187,734` (stick) toward `327,734`
- now the guest stands at: `"{"x":1.6,"z":-3.6,"yaw":3.14}"`
- pushing the stick at `304,918` (stick) toward `444,918`
- now the guest stands at: `"{"x":1.6,"z":-3.6,"yaw":3.14}"`
- the host's copy of the guest: `"{"x":1.6,"z":-3.6}"`
- **FAIL**: the guest did not move when the stick was pushed at any of the three points
- **the host sees the guest move**
- screenshot: `proof-shots/9-guest-after-stick.png`

## A. the names
- the host's own guest list says: `"{\"g1\":{\"x\":1.6,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\"}}"`
- **the host sees the guest's real name: BRO**
