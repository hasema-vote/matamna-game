# two-device LAN test (host + guest on one runner)

run: 10 · commit: a383ac1c8cf3e348bcd1814aa0593b90cc49e533
code under test: net.js `c2f78ae29b4d6387` · netsrv.js `f73256caec41efae` · game.js `e9c73eb0dca6c2f4`
- kvm: crw-rw-rw- 1 root kvm 10, 232 Dec 16 23:12 /dev/kvm
- sdkmanager exit: 0 · image: /usr/local/lib/android/sdk/system-images/android-30/google_apis/x86_64

## Phase 0 - disposable key (in-runner only)
- app under test: `package: name='com.hasema.rottest' versionCode='1' versionName='rot1' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15' targetSdkVersion:'35' `
- gradle sdk vars: `minSdkVersion=23 compileSdkVersion=35 targetSdkVersion=35 `
- signed with a disposable key: 4466666 bytes · sha256 f6408c0e47b54fa12fb305011f35a9aa
- avd lanhost create exit: 0 · files: lanhost.avd lanhost.ini 
- emulator -list-avds: `lanhost `
- **emulator-5556 booted**
- avd languard create exit: 0 · files: languard.avd languard.ini lanhost.avd lanhost.ini 
- emulator -list-avds: `languard lanhost `
- **emulator-5558 booted**

## Install and launch on both
- install on emulator-5556: 0 · Install command complete in 631 ms
