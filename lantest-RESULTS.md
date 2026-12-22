# LAN test on the shipped netsrv.js

netsrv.js sha256: +b1e86635e12cec72e74d42d89a82b3f50c454b16a23d9e5ce21e70f586ac4ade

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
