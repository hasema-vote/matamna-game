# two-device LAN test (host + guest on one runner)

run: 1 · commit: da4a3fc7fab7c9c02675fd1a1b7ea6e24fbdeef1
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 21:06 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- signed with a disposable key: 4466666 bytes · sha256 72f87b1bd5e4e63a626245c8670e877c
- avd lanhost create exit: 0 · files: 
