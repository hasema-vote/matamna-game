# build 126 proof (second pass): names, walk, nothing floating

run: 3 · commit: ebe6c16d3f17b875035b614498ae3e617c23a828
code under test: game.js `b488b3e4479b1fba` · character.js `eb68084118a0b894` · net.js `09da2e64aa53ebbf`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4466666 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 828 ms
- install on emulator-5558: 0 · Install command complete in 5337 ms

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

## A. the names
- the host's own guest list says: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\"}}"`
- **the host sees the guest's real name: BRO**
- the guest's screen names the host: `"MIZO"`
- **the guest sees the host's real name: MIZO**

## face them at each other in the open floor
- host looking at the guest: `"{\"facing\":1}"`
- guest looking at the host: `"{\"facing\":1}"`
- the host's tag element: `"{"text":"BRO","display":"block","opacity":"1","left":"425.5px","top":"147.374px","font":"14px"}"`
- the guest's tag element: `"{"text":"MIZO","display":"block","opacity":"1","left":"425.5px","top":"146.729px","font":"14px"}"`
- screenshot: `proof-shots/3-host-sees-guest-name.png`
- screenshot: `proof-shots/4-guest-sees-host-name.png`

## where the guest can actually walk
- spot 0,0: before `"{"x":0,"z":0}"` after `"{"x":3.12,"z":0}"`
- **the guest walks, at spot 0 0**

## B. walking on real key input
- standing still: `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0.01,\"y\":0}"`
- screenshot: `proof-shots/5-before-walk.png`
- frame 1 (a) · `"{\"legs\":[-0.222,0.222],\"arms\":[0.197,-0.197],\"walk\":0.54,\"y\":0.013}"`
- frame 2 (a) · `"{\"legs\":[0.127,-0.127],\"arms\":[-0.113,0.113],\"walk\":0.23,\"y\":0.007}"`
- frame 3 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 4 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 5 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 6 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 7 (d) · `"{\"legs\":[0.466,-0.466],\"arms\":[-0.413,0.413],\"walk\":0.9,\"y\":0.026}"`
- frame 8 (d) · `"{\"legs\":[0.361,-0.361],\"arms\":[-0.32,0.32],\"walk\":0.6,\"y\":0.02}"`
- frame 9 (d) · `"{\"legs\":[-0.505,0.505],\"arms\":[0.448,-0.448],\"walk\":0.89,\"y\":0.029}"`
- frame 10 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 11 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 12 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 13 (a) · `"{\"legs\":[0.237,-0.237],\"arms\":[-0.211,0.211],\"walk\":0.55,\"y\":0.013}"`
- frame 14 (a) · `"{\"legs\":[0.074,-0.074],\"arms\":[-0.065,0.065],\"walk\":0.97,\"y\":0.004}"`
- frame 15 (a) · `"{\"legs\":[0.339,-0.339],\"arms\":[-0.301,0.301],\"walk\":0.88,\"y\":0.019}"`
- frame 16 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- captured 16 frames from the host's screen while the guest walked
- the guest's own position now: `"{"x":6.63,"z":0}"`
- the host's copy of the guest now: `"{"x":6.63,"z":0}"`

## C. both avatars on the same spot: nothing may float
- the host's view of the guest when they stand together: `"[{\"id\":\"g1\",\"visible\":false}]"`
- **the guest's avatar is hidden when the camera is inside it**
- screenshot: `proof-shots/6-same-spot-nothing-floating.png`
- screenshot: `proof-shots/7-guest-beside-the-host.png`

## summary
all three proofs came out
