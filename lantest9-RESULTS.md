# two-device LAN test (host + guest on one runner)

run: 12 · commit: 4826110b02a8a8d9b66da2be4fa4200034a1f639
code under test: net.js `4cc7f20601111560` · netsrv.js `f6c74d51459fe6f1` · game.js `9dab8f6ad4e3637b`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 23:31 /dev/kvm
- sdkmanager exit: 1 · image: MISSING

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 24b6dfd9e0779fe3ec5d9ef3e2e0f70d
- **FAIL**: emulator binary missing at /usr/local/lib/android/sdk/emulator/emulator

## summary
stopped: host emulator did not boot
