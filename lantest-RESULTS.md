# LAN test on the shipped netsrv.js

netsrv.js sha256: +85286da7d15b5bba6d36ae98dc90f8b311a97ee3cc7149f9b6b7d754cedc2a98

## host: guest registers, then is dropped after 6s of silence
```
server [ 'http://10.0.0.2:8080' ]
after first /pos: snapshot? true notices []
guestPlayers [ 'g1' ] {"g1":{"x":1.5,"z":-3.6,"yaw":3.1,"hy":3.1,"name":"زيون","look":{"gender":"boy","outfit":"chef"},"carrying":"pizza|raw"}}
state notices for other ip: []
after 1.5s still present: 1 notices [ 'join' ]
after 8s present: 0
notices now: [ 'join:زيون', 'leave:زيون' ]
```

## guest: host goes silent
```
  onLost after 6.0s
  result: lost detected
```
