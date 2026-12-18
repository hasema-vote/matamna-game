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
- host's own saved name: `"{\"active\":\"0\",\"names\":{\"matamna_slot1\":\"MIZO\"}}"`
- guest's own saved name: `"{\"active\":\"0\",\"names\":{\"matamna_slot1\":\"BRO\"}}"`
- host mode: `"play"` · guest mode: `"play"`
- screenshot: `proof-shots/1-host-in-game.png`
- screenshot: `proof-shots/2-guest-in-game.png`

## the host opens the restaurant, the guest joins from the friends screen
- host server: `"{\"err\":null,\"urls\":[\"http://10.0.2.16:8080\",\"http://10.0.2.15:8080\"]}"`
- host's guest list: `"{\"g1\":{\"x\":0,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\",\"look\":{\"gender\":\"boy\",\"outfit\":\"chef\",\"shirt\":\"#f6f3ea\",\"skin\":\"#d8a87a\",\"hat\":\"#f6f3ea\"}}}"`
- **the guest joined the host's restaurant**

## S. the guest lands by the door, and moves the way he plays
- the guest spawned at: `"{"x":1.6,"z":-3.6,"yaw":3.14}"`
- screenshot: `proof-shots/8-guest-spawn.png`
- guest framebuffer: `1600x720`
- the on-screen stick: `67,293,106,106,800,360,block`
- pressing the stick at `134,586` and dragging right, real touch
- right after the drag the guest stands at: `"{"x":-6.65,"z":-3.6,"yaw":3.14}"`
- two seconds later the guest stands at: `"{"x":-6.65,"z":-3.6,"yaw":3.14}"`
- the host's copy of the guest: `"{"x":-6.65,"z":-3.6}"`
- **the guest moves on a real touch of the on-screen stick**
- **the position holds, the host does not snap it back**
- **the host sees the guest move**
- screenshot: `proof-shots/9-guest-after-stick.png`

## A. the names
- the host's own guest list says: `"{\"g1\":{\"x\":-6.65,\"z\":-3.6,\"yaw\":3.14,\"name\":\"BRO\",\"look\":{\"gender\":\"boy\",\"outfit\":\"chef\",\"shirt\":\"#f6f3ea\",\"skin\":\"#d8a87a\",\"hat\":\"#f6f3ea\"}}}"`
- **the host sees the guest's real name: BRO**
- the guest's screen names the host: ``
- the guest probe came back empty here; the plate probe after facing them is the check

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
- spot 0,0: before `"{"x":0,"z":0}"` after `"{"x":5.04,"z":0}"`
- **the guest walks, at spot 0 0**

## B. walking on real key input
- standing still: `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0.02,\"y\":0}"`
- screenshot: `proof-shots/5-before-walk.png`
- frame 1 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 2 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 3 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 4 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 5 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 6 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 7 (d) · `"{\"legs\":[-0.28,0.28],\"arms\":[0.248,-0.248],\"walk\":0.51,\"y\":0.016}"`
- frame 8 (d) · `"{\"legs\":[-0.232,0.232],\"arms\":[0.206,-0.206],\"walk\":0.38,\"y\":0.013}"`
- frame 9 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 10 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 11 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 12 (d) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 13 (a) · `"{\"legs\":[-0.3,0.3],\"arms\":[0.266,-0.266],\"walk\":0.72,\"y\":0.017}"`
- frame 14 (a) · `"{\"legs\":[-0.324,0.324],\"arms\":[0.287,-0.287],\"walk\":0.7,\"y\":0.018}"`
- frame 15 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- frame 16 (a) · `"{\"legs\":[0,0],\"arms\":[0,0],\"walk\":0,\"y\":0}"`
- captured 16 frames from the host's screen while the guest walked
- the guest's own position now: `"{"x":6.6,"z":0}"`
- the host's copy of the guest now: `"{"x":6.6,"z":0}"`

## C. both avatars on the same spot: nothing may float
- the host's view of the guest when they stand together: `"[{\"id\":\"g1\",\"visible\":false}]"`
- **the guest's avatar is hidden when the camera is inside it**
- screenshot: `proof-shots/6-same-spot-nothing-floating.png`
- screenshot: `proof-shots/7-guest-beside-the-host.png`

## D. the auto-search shows one room, not two
- the search list after two scans: `"{"rows":1,"items":["مطعم MIZO | 10.0.2.2:8080"]}"`
- **one room, listed once**
- screenshot: `proof-shots/10-one-room-only.png`

## F. the body faces the way it walks, in all four directions
- the stick is at `134,586` for this press
- right: walked (0,-3.6) -> (-6.65,-3.6), travel facing -1.571, host shows -1.571
- **right: the body faces the way it walks**
- the stick is at `134,586` for this press
- left: walked (0,-3.6) -> (6.62,-3.6), travel facing 1.571, host shows -4.712
- **left: the body faces the way it walks**
- the stick is at `134,586` for this press
- up: walked (0,-3.6) -> (0,-2.79), travel facing 0.000, host shows -6.283
- **up: the body faces the way it walks**
- the stick is at `134,586` for this press
- down: walked (0,-3.6) -> (0,-4.04), travel facing 3.142, host shows -9.425
- **down: the body faces the way it walks**
- screenshot: `proof-shots/11-facing.png`

## X. the guest avatar only moves forward while it walks
- the stick is at `134,586` for this press
- host samples (screen x, visible): ` 425,1 420,1 409,1 384,1 338,1 281,1 214,1 214,1 214,1 214,1 214,1 214,1`
- backward jumps or invisible frames: `0`
- distinct positions seen while walking: `7`
- **the avatar moves forward only and never disappears while walking**
- screenshot: `proof-shots/12-no-flicker.png`

## L. the guest leaves, and comes back wearing what they arrived in
- the guest app was stopped; waiting for the host to drop the avatar
- chefs left on the host: `0`
- screenshot: `proof-shots/13-guest-left.png`
- **the host dropped the departed guest**
- the guest's own save now says: `matamna_slot1=cook`
- emulator-5558: "name set and start pressed"
- emulator-5558: saved name `BRO`
- emulator-5558: "slot: كمّل"
- emulator-5558: "tutorial hidden"
- the returning guest as the host draws them: `boy|cook|#f6f3ea|#d8a87a|#f6f3ea`
- **the rejoin wears the outfit the guest actually arrived in**
- screenshot: `proof-shots/14-guest-rejoined.png`

## summary
all three proofs came out
