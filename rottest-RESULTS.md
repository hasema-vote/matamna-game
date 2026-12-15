# rot-test results (disposable keys only, no production material)

run: 1 · commit: fc622f395ff78f5011cdcaeea1facf2166b6af7f · app id: `com.hasema.rottest` · build-tools: `/usr/local/lib/android/sdk/build-tools/37.0.0`

## Phase 0 — disposable signing keys
- lineage created (1908 bytes)
- `appA.apk` built (4466666 bytes)
- `appAB.apk` built (4470762 bytes)
```
V3.0 Signer: certificate SHA-256 digest: 9cfeae651e4fca41f5d2fec5d017a285a11f433241362522de3c74a9bcb16ad2
V3.0 Signer: certificate SHA-256 digest: bcf77507fc97e79fd4a4f40c3dc58612db5dc4de47ee1b1c01ce37075ca8e9c0
```
- **FAIL**: API 33 emulator did not boot
- **FAIL**: API 30 emulators did not boot

## summary
some checks failed — see FAIL lines above
