# two-device LAN test (host + guest on one runner)

run: 4 · commit: b21775a7553bed77707e905bf94b1f4f52b5e814
code under test: net.js `cc53270c3979a267` · netsrv.js `ce4d117bf4c06bde` · game.js `3cae45c9f54184a6`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 22:18 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- signed with a disposable key: 4466666 bytes · sha256 5763cacb135053d153b2d7931f9115e4
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
