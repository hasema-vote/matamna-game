# build 126 proof (second pass): names, walk, nothing floating

run: 12 · commit: 33fc8bfbcbf1e70e815001656b6a0b34d5504a9a
code under test: game.js `b83e188791cb7202` · character.js `eb68084118a0b894` · net.js `a38c2043c71c1bc1`
- animateWalk in character.js: 1 · updateRemoteChefs in game.js: 1 · join sends the player name: 5
- sdkmanager exit: 0
- app under test: `package: name='com.hasema.rottest' versionCode='126' versionName='proof126' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' `
- signed with a disposable key: 4470762 bytes
- avd proofhost create exit: 0 · list-avds: `proofhost `
- **emulator-5556 booted**
- avd proofguest create exit: 0 · list-avds: `proofguest proofhost `
- **emulator-5558 booted**

## install and launch on both
- install on emulator-5556: 0 · Install command complete in 1148 ms
- install on emulator-5558: 0 · Install command complete in 4104 ms

## names through the game's own start screen (field filled, real button pressed)
- emulator-5556: "name set and start pressed"
- emulator-5556: "slot: كمّل"
- emulator-5556: "started"
- the guest runs portrait like his phone: `Physical size: 1080x2340
Override size: 720x1600`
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
- host's guest list: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\",\"look\":null}}"`
- **the guest joined the host's restaurant**

## S. the guest lands by the door, and moves the way he plays
- the guest spawned at: `"{"x":1.6,"z":-3.6,"yaw":3.14}"`
- screenshot: `proof-shots/8-guest-spawn.png`
- guest framebuffer: `1600x720`
- the on-screen stick: `67,293,106,106,800,360,block`
- pressing the stick at `134,586` and dragging right, real touch
- right after the drag the guest stands at: `"{"x":-6.62,"z":-3.6,"yaw":3.14}"`
- two seconds later the guest stands at: `"{"x":-6.62,"z":-3.6,"yaw":3.14}"`
- the host's copy of the guest: `"no chef"`
- **the guest moves on a real touch of the on-screen stick**
- **the position holds, the host does not snap it back**
- **the host sees the guest move**
- screenshot: `proof-shots/9-guest-after-stick.png`

## A. the names
- the host's own guest list says: `"{\"g1\":{\"x\":-6.62,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\",\"look\":null}}"`
- **the host sees the guest's real name: BRO**
- the guest's screen names the host: ``
- the guest probe came back empty here; the plate probe after facing them is the check

## face them at each other in the open floor
- host looking at the guest: `"{\"facing\":1}"`
- guest looking at the host: `"{\"facing\":1}"`
- the host's tag element: `"no chef"`
- the guest's tag element: `"{"text":"MIZO","visible":true,"y":2.12,"w":1.35,"h":0.38,"htmlTags":0}"`
- legacy html name tags on the host: `"0"`
- legacy html name tags on the guest: `"0"`
- **one plate per player: no html name tag is left**
- screenshot: `proof-shots/3-host-sees-guest-name.png`
- screenshot: `proof-shots/4-guest-sees-host-name.png`

## where the guest can actually walk
- spot 0,0: before `"{"x":0,"z":0}"` after `"{"x":5.26,"z":0}"`
- **the guest walks, at spot 0 0**

## B. walking on real key input
- standing still: `"no chef"`
- screenshot: `proof-shots/5-before-walk.png`
- frame 1 (a) · `"no chef"`
- frame 2 (a) · `"no chef"`
- frame 3 (a) · `"no chef"`
- frame 4 (a) · `"no chef"`
- frame 5 (a) · `"no chef"`
- frame 6 (a) · `"no chef"`
- frame 7 (d) · `"no chef"`
- frame 8 (d) · `"no chef"`
- frame 9 (d) · `"no chef"`
- frame 10 (d) · `"no chef"`
- frame 11 (d) · `"no chef"`
- frame 12 (d) · `"no chef"`
- frame 13 (a) · `"no chef"`
- frame 14 (a) · `"no chef"`
- frame 15 (a) · `"no chef"`
- frame 16 (a) · `"no chef"`
- captured 16 frames from the host's screen while the guest walked
- the guest's own position now: `"{"x":6.6,"z":0}"`
- the host's copy of the guest now: `"no chef"`

## C. both avatars on the same spot: nothing may float
- the host's view of the guest when they stand together: `"[]"`
- **FAIL**: the avatar is still drawn inside the camera
- screenshot: `proof-shots/6-same-spot-nothing-floating.png`
- screenshot: `proof-shots/7-guest-beside-the-host.png`

## D. the auto-search shows one room, not two
- the search list after two scans: `"{"rows":1,"items":["مطعم MIZO | 10.0.2.2:8080"]}"`
- **one room, listed once**
- screenshot: `proof-shots/10-one-room-only.png`

## F. the body faces the way it walks, in all four directions
- right: walked (1.7,4.4) -> (1.7,4.4), travel facing still, host shows none
- **FAIL**: right: the guest did not move or the host has no chef
- left: walked (1.7,4.4) -> (1.7,4.4), travel facing still, host shows none
- **FAIL**: left: the guest did not move or the host has no chef
- up: walked (1.7,4.4) -> (1.7,4.4), travel facing still, host shows none
- **FAIL**: up: the guest did not move or the host has no chef
- down: walked (1.7,4.4) -> (1.7,4.4), travel facing still, host shows none
- **FAIL**: down: the guest did not move or the host has no chef
- screenshot: `proof-shots/11-facing.png`

## X. the guest avatar only moves forward while it walks
- host samples (screen x, visible): ` none none none none none none none none none none none none`
- backward jumps or invisible frames: `1211`
- **FAIL**: the avatar jumps back or vanishes while walking (1211)
- screenshot: `proof-shots/12-no-flicker.png`

## L. the guest leaves, and comes back wearing what they arrived in
- the guest app was stopped; waiting for the host to drop the avatar
- chefs left on the host: `0`
- screenshot: `proof-shots/13-guest-left.png`
- **the host dropped the departed guest**
- emulator-5558: "name set and start pressed"
- emulator-5558: "slot: كمّل"
- emulator-5558: "tutorial hidden"
- the returning guest as the host draws them: `no chef`
- **FAIL**: the rejoin kept a cached look (no chef)
- screenshot: `proof-shots/14-guest-rejoined.png`

## summary
at least one proof did not come out (see the FAIL lines)
