# LAN test (run +1+)

netsrv.js sha256: +5a04dc94c1ad5f92fdc75cf5ba6d7603b3d50d0b5eb7aff20df8f5b5e4e38306

## host: guest registers, then is dropped after 6s of silence
```
server [ 'http://10.0.0.2:8080' ]
after first /pos: snapshot? true notices []
guestPlayers [ 'g1' ] {"g1":{"x":1.5,"z":-3.6,"yaw":3.1,"hy":3.1,"name":"زيون","look":{"gender":"boy","outfit":"chef"}}}
state notices for other ip: []
after 1.5s still present: 1 notices []
after 8s present: 0
notices now: []
```

## guest: host goes silent
```
  onLost after 20.0s
  result: lost detected
```
