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
- the guest's screen names the host: ``
- **FAIL**: the guest does not see the host's name

## face them at each other in the open floor
- host looking at the guest: `"{\"facing\":1}"`
- guest looking at the host: `"{\"facing\":1}"`
- the host's tag element: `"{"text":"BRO","visible":true,"y":2.12,"w":1.35,"h":0.38,"htmlTags":0}"`
- the guest's tag element: `"{"text":"MIZO","visible":true,"y":2.12,"w":1.35,"h":0.38,"htmlTags":0}"`
- legacy html name tags on the host: `"0"`
- legacy html name tags on the guest: `"0"`
- **one plate per player: no html name tag is left**
- screenshot: `proof-shots/3-host-sees-guest-name.png`
- screenshot: `proof-shots/4-guest-sees-host-name.png`

## where the guest can actually walk
- spot 0,0: before `"{"x":0,"z":0}"` after `"{"x":4.69,"z":0}"`
- **the guest walks, at spot 0 0**

## B. walking on real key input
- standing still: `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- screenshot: `proof-shots/5-before-walk.png`
- frame 1 (a) · `"{\"legs\":[0.083,-0.083],\"arms\":[-0.073,0.073],\"walk\":0.55,\"y\":0.005}"`
- frame 2 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 3 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 4 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 5 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 6 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 7 (d) · `"{\"legs\":[-0.553,0.553],\"arms\":[0.491,-0.491],\"walk\":0.98,\"y\":0.031}"`
- frame 8 (d) · `"{\"legs\":[-0.295,0.295],\"arms\":[0.262,-0.262],\"walk\":0.99,\"y\":0.017}"`
- frame 9 (d) · `"{\"legs\":[-0.201,0.201],\"arms\":[0.178,-0.178],\"walk\":0.96,\"y\":0.011}"`
- frame 10 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 11 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 12 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 13 (a) · `"{\"legs\":[-0.001,0.001],\"arms\":[0.001,-0.001],\"walk\":0.96,\"y\":0}"`
- frame 14 (a) · `"{\"legs\":[0.208,-0.208],\"arms\":[-0.185,0.185],\"walk\":0.34,\"y\":0.012}"`
- frame 15 (a) · `"{\"legs\":[0.493,-0.493],\"arms\":[-0.437,0.437],\"walk\":0.92,\"y\":0.028}"`
- frame 16 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- captured 16 frames from the host's screen while the guest walked
- the guest's own position now: `"{"x":6.49,"z":0}"`
- the host's copy of the guest now: `"{"x":6.49,"z":0}"`

## C. both avatars on the same spot: nothing may float
- the host's view of the guest when they stand together: `"[{\"id\":\"g1\",\"visible\":false}]"`
- **the guest's avatar is hidden when the camera is inside it**
- screenshot: `proof-shots/6-same-spot-nothing-floating.png`
- screenshot: `proof-shots/7-guest-beside-the-host.png`

## D. the auto-search shows one room, not two
- the search list after two scans: `"{"rows":1,"items":["مطعم MIZO | 10.0.2.2:8080"]}"`
- **one room, listed once**
- screenshot: `proof-shots/10-one-room-only.png`

## summary
at least one proof did not come out (see the FAIL lines)
