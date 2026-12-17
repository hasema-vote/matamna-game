#!/usr/bin/env python3
"""Build 126: names, walk animation, and the avatar that used to swallow the camera.

Edits in game.js and one in character.js. Every replacement must match exactly once, and
both files must end up byte-identical to the versions that were reviewed, or this script
stops instead of shipping something else.
"""
import hashlib
import pathlib
import sys

EXPECT = {
    'game.js': 'ae67292490eb84f57aa4d82571370c7757cc143cf267fc1109802396fef49bc2',
    'character.js': 'eb68084118a0b8941d226c1b8c27047937696d11927dca43d6024e881630b17f',
}

WALK = '''  /* ---------- مشية اللاعب: الرجلين والدراعات بيتحركوا مع بعض ---------- */
  window.animateWalk = function (mesh, phase, amount) {
    if (!mesh || !mesh.userData) return 0;
    var ud = mesh.userData;
    var k = (amount === undefined || amount === null) ? 1 : Math.max(0, Math.min(1, amount));
    var sw = Math.sin(phase) * k;
    if (ud.legs) {
      ud.legs[0].rotation.x = sw * 0.62;
      ud.legs[1].rotation.x = -sw * 0.62;
      if (ud.legs[0].userData.knee) ud.legs[0].userData.knee.rotation.x = Math.max(0, -sw) * 0.7;
      if (ud.legs[1].userData.knee) ud.legs[1].userData.knee.rotation.x = Math.max(0, sw) * 0.7;
    }
    if (ud.arms) {
      ud.arms[0].rotation.x = -sw * 0.55;
      ud.arms[1].rotation.x = sw * 0.55;
    }
    ud.walkY = Math.abs(Math.sin(phase)) * 0.035 * k;
    return ud.walkY;
  };

'''

REMOTE_FN = '''  /* اللاعب التاني: بنحركه ناعم ناحية آخر مكان جاله، وبنمشيه لما يكون بيتحرك */
  function updateRemoteChefs(dt) {
    for (var id in remoteChefs) {
      var m = remoteChefs[id];
      var ud = m.userData || (m.userData = {});
      var tx = ud.tx === undefined ? m.position.x : ud.tx;
      var tz = ud.tz === undefined ? m.position.z : ud.tz;
      var dx = tx - m.position.x, dz = tz - m.position.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      var speed = 0;
      if (d > 0.004) {
        var step = Math.min(d, Math.max(2.2, d * 8) * dt);
        m.position.x += dx / d * step;
        m.position.z += dz / d * step;
        speed = step / Math.max(dt, 0.0001);
        ud.tyaw = Math.atan2(dx, dz);
      }
      if (ud.tyaw !== undefined) {
        var want = ud.tyaw + Math.PI;
        var diff = ((want - m.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        m.rotation.y += diff * Math.min(1, dt * 12);
      }
      var target = speed > 0.25 ? Math.min(1, speed / 2.4) : 0;
      ud.walkAmt = (ud.walkAmt || 0) + (target - (ud.walkAmt || 0)) * Math.min(1, dt * 9);
      if (ud.walkAmt > 0.03) {
        ud.phase = (ud.phase || 0) + dt * (6.2 + 3.4 * ud.walkAmt);
        var bob = window.animateWalk ? window.animateWalk(m, ud.phase, ud.walkAmt) : 0;
        m.position.y = bob || 0;
      } else {
        if (window.animateWalk) window.animateWalk(m, 0, 0);
        m.position.y = 0;
      }
      /* لو الكاميرا بقت جوه الافاتار: نخفيه زي الزباين، بدل ما نبان جوه راسه */
      var ndx = m.position.x - player.x, ndz = m.position.z - player.z;
      m.visible = Math.sqrt(ndx * ndx + ndz * ndz) > 0.95;
    }
  }
'''

PAIRS_GAME = [
    (
        "    lp.carrying = hand ? (hand.dish.id + '|' + hand.stage) : null;",
        "    lp.carrying = hand ? (hand.dish.id + '|' + hand.stage) : null;\n"
        "    /* الاسم واللون بيتقراوا كل نبضة: اللاعب بيكتب اسمه بعد ما اللعبة قامت */\n"
        "    lp.name = (save && save.name) || '\u0627\u0644\u0634\u064a\u0641';\n"
        "    if (save && save.shirt) lp.color = save.shirt;",
    ),
    (
        "    var a = Math.max(0.45, Math.min(1, (9 - dist) / 5));",
        "    var a = Math.max(0.8, Math.min(1, (14 - dist) / 8));",
    ),
    (
        "    mesh.position.set(info.x || 0, 0, info.z || 0);",
        "    mesh.position.set(info.x || 0, 0, info.z || 0);\n"
        "    mesh.userData.tx = info.x || 0;\n"
        "    mesh.userData.tz = info.z || 0;\n"
        "    mesh.userData.phase = 0;\n"
        "    mesh.userData.walkAmt = 0;",
    ),
    (
        "      var m = remoteChefs[id] || makeRemoteChef(id, p);\n"
        "      m.position.x = p.x; m.position.z = p.z;\n"
        "      if (p.yaw !== undefined) m.rotation.y = p.yaw + Math.PI;\n"
        "      updatePlayerTag(m, p.name);",
        "      var m = remoteChefs[id] || makeRemoteChef(id, p);\n"
        "      /* الهدف بس هنا: الحركة نفسها بتتم في اللوب عشان يمشي ناعم مش ينط */\n"
        "      m.userData.tx = p.x; m.userData.tz = p.z;\n"
        "      if (p.yaw !== undefined) m.userData.tyaw = p.yaw;\n"
        "      updatePlayerTag(m, p.name);",
    ),
    (
        "      updateCustomers(dt);\n      updateCook(dt);",
        "      updateCustomers(dt);\n      updateRemoteChefs(dt);\n      updateCook(dt);",
    ),
    (
        "      try {\n        startGame();\n      } catch (e) {",
        "      try {\n        startGame();\n"
        "        /* الضيف ميقفش على نفس نقطة المضيف: كنا بنلاقي الكاميرا جوه راسه */\n"
        "        player.x = 1.8; player.z = -1.6;\n"
        "      } catch (e) {",
    ),
]

ANCHOR = "      updatePlayerTag(m, p.name);\n    }\n  }\n  function adoptCustomer(cs) {"
ANCHOR_NEW = "      updatePlayerTag(m, p.name);\n    }\n  }\n" + REMOTE_FN + "  function adoptCustomer(cs) {"


def check(path, s):
    got = hashlib.sha256(s.encode('utf-8')).hexdigest()
    want = EXPECT.get(path, '')
    if want and not want.startswith('__') and got != want:
        print('::error::%s is not the reviewed file (%s)' % (path, got))
        return None
    return got


def main():
    p = pathlib.Path('game.js')
    s = p.read_text(encoding='utf-8')
    for old, new in PAIRS_GAME:
        n = s.count(old)
        if n != 1:
            print('::error::game.js: expected exactly one match, found %d' % n)
            print(old[:160])
            return 1
        s = s.replace(old, new, 1)
    if s.count(ANCHOR) != 1:
        print('::error::game.js: could not find where applyRemotePlayers ends')
        return 1
    s = s.replace(ANCHOR, ANCHOR_NEW, 1)
    got = check('game.js', s)
    if not got:
        return 1
    p.write_text(s, encoding='utf-8')
    print('game.js sha256 %s' % got)

    p = pathlib.Path('character.js')
    c = p.read_text(encoding='utf-8')
    old = '  window.OUTFITS = OUTFITS;'
    if c.count(old) != 1:
        print('::error::character.js: expected one match for the export line')
        return 1
    c = c.replace(old, WALK + old, 1)
    got = check('character.js', c)
    if not got:
        return 1
    p.write_text(c, encoding='utf-8')
    print('character.js sha256 %s' % got)
    print('all edits landed')
    return 0


if __name__ == '__main__':
    sys.exit(main())
