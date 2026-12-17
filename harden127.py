#!/usr/bin/env python3
"""Build 126, second pass: the join paths were sending a hardcoded name.

Net.clientPoll takes the name to announce, and two of the three call sites passed the
literal 'الشيف' instead of the player's own name. Those are exactly the paths Mizo used:
the «ادخل» button in the panel and «دخول» on the friends screen. The result must be the
reviewed file, or this script stops.
"""
import hashlib
import pathlib
import sys

EXPECT_NET = '09da2e64aa53ebbf081b4f7846a30adfbab75db4cfa429af9eab556a84ed34ac'

NAME_EXPR = "(Net.players.local && Net.players.local.name) || '\u0627\u0644\u0634\u064a\u0641'"

PAIRS = [
    ("          Net.clientPoll(addr, '\u0627\u0644\u0634\u064a\u0641');",
     "          Net.clientPoll(addr, " + NAME_EXPR + ");"),
    ("        Net.clientPoll(a, '\u0627\u0644\u0634\u064a\u0641');",
     "        Net.clientPoll(a, " + NAME_EXPR + ");"),
]


def main():
    p = pathlib.Path('net.js')
    s = p.read_text(encoding='utf-8')
    for old, new in PAIRS:
        n = s.count(old)
        if n != 1:
            print('::error::net.js: expected exactly one match, found %d' % n)
            print(old[:120])
            return 1
        s = s.replace(old, new, 1)
    got = hashlib.sha256(s.encode('utf-8')).hexdigest()
    if not EXPECT_NET.startswith('__') and got != EXPECT_NET:
        print('::error::net.js is not the reviewed file (%s)' % got)
        return 1
    p.write_text(s, encoding='utf-8')
    print('net.js sha256 %s' % got)
    print('the join paths now announce the player\'s own name')
    return 0


if __name__ == '__main__':
    sys.exit(main())
