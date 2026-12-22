# the shared radio, both directions

Harness: `radtest.js` — loads the real `netsrv.js` request handler and the real
`MATAMNA_RADIO_ON_ADD` / `radioDownload` out of `game.js`, then drives them with
disposable in-memory clips (450 KB, 300 KB, 120 KB).

```
PASS A1 the guest upload landed in the host room list — ["3|clipA.mp3"]
PASS A2 the host is told a track arrived — صاحبك ضاف أغنية للراديو المشترك: clipA.mp3
PASS A3 another player sees the track in the shared list — ["3|clipA.mp3"]
PASS A4 the guest gets the very clip it added back, byte for byte — 450000/450000 bytes
PASS B1 the host add is in the room list
PASS B2 the guest gets the host clip it tapped, not whatever the host is playing — 300000/300000 bytes
PASS C1 an unknown id comes back as notfound
PASS D1 the live-track pull still returns the host current track
ALL PASS
```

## what the harness found before the fix (commit 2c94dca)

1. Every `POST /radio/put` was swallowed by the `/radio` branch and answered
   `no-track`, so a guest's track never reached the host at all — while the game
   told the guest "the song is in your friend's library".
2. The server concatenated the base64 of each chunk. The `=` padding at the end
   of every chunk stops the decode at the first chunk: a 450,000-byte clip
   arrived as 200,000 bytes (`total=200000`).
3. The guest never sent the id of the track it tapped, so the host served
   whatever it was playing at that moment, or `no-track`.

## the guard

The room's shared list is filled only from `MATAMNA_RADIO_ON_ADD`, which is
called only from the radio panel's "add a song" file input. Nothing in the code
enumerates a phone's music library, so the shared list can only hold tracks a
player deliberately added. When a track is added the player is told the audio
file is being sent to the other device.
