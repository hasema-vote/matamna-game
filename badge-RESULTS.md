# the version badge on the published apk

run: 1
- apk: https://github.com/hasema-vote/matamna-game/releases/download/v3.9.3-lan/matamna-125.apk
- sdkmanager exit: 0
- downloaded: 4429814 bytes · sha256 f8e8aeadfe949d1fccddbbfe5c399064bb1f466e89af454a24dda83c7eb3f64f
- aapt: `package: name='com.hasema.matamna' versionCode='125' versionName='3.9.3' platformBuildVersionName='15' platformBuildVersionCode='35' compileSdkVersion='35' compileSdkVersionCodename='15'`
- avd create exit: 0 · emulator -list-avds: `badge30 `
- boot_completed: 1
- install: 0 · Success
- read 1: ``
- read 2: ``
- read 3: ``
- read 4: ``
- read 5: ``
- read 6: ``
- read 7: ``
- read 8: ``
- read 9: ``
- read 10: ``
- read 11: ``
- read 12: ``
- screenshot: `badge-shots/1-start-screen.png`
- **FAIL**: the badge did not read 3.9.3 (last read: '')
- installed:     versionCode=125 minSdk=23 targetSdk=35
- installed:     versionName=3.9.3

## summary
the badge check did not confirm
