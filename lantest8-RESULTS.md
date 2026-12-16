# two-device LAN test (host + guest on one runner)

run: 11 · commit: 6cef3d518dae6a66cc72dabb5f7783448eedef20
code under test: net.js `4cc7f20601111560` · netsrv.js `f6c74d51459fe6f1` · game.js `9dab8f6ad4e3637b`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 23:14 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 0e9b4431f3a9d8fe90ce3d61b9b99bdd
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 774 ms
- install on emulator-5558: 0 · Install command complete in 11437 ms
