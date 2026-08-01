# HASHLINE INDEX

목적:
- 다른 에이전트가 `src/config/block*.js`의 로그 무결성 값을 빠르게 확인할 수 있도록 인덱스를 제공한다.

검증 규칙:
- `hashline=...` 줄을 제외한 `lines` 본문을 `\n`으로 연결한 payload를 SHA-256 해시한다.
- 기대값은 각 로그의 마지막 `hashline=sha256:...` 값이다.

## recovery_0

- `지안-식탁-진로표.log` -> `sha256:da05b0abed509af0cd4019d33e6057d4579d255a0548e969ff42da7da2ac20d2`
- `구급차07-이송통화.log` -> `sha256:cf7866baae5bd186e23d11cf60dd6426cc2b07227539a410e95e16b75c07119a`
- `B동-대피훈련.log` -> `sha256:f6e4c288d649f6ea52239781e5fdaaeb34daff778bddec70abcc1d45a9d9f5f0`
- `은재-가족공유-병실.log` -> `sha256:e6b8a1967c400af56b6c9026c23a379ac8b059337bfcbeba0e133635688f294a`

## recovery_1

- `졸업앨범-자동편집.log` -> `sha256:bd90fc0cff3004f6e22987c2516058da37fc516e1a27779be3bd3cd53a66e4cc`
- `태오-쉼터통화.log` -> `sha256:f50f27137ece06c8bea9dfc87d5bf3254a92c37ceb82dbe0fef4f4e05e5a3082`
- `가족일기-공동편집.log` -> `sha256:45295f7f9504b6ffa9ee2a4172927e211d166a488f42e5531f60e9921cf23e06`

## recovery_2

- `새벽배송-단체통화.log` -> `sha256:6c7bdd50fac6d9ccdee926cbc3d22a318d98ddc66b05a3500ad5a87933fbac36`
- `퇴원상담-투약기.log` -> `sha256:7b75f56984f174f3a40f6ccb9f786ec83bdd2f4685e6e7fa82e9930f1e8c3daf`
- `금요일-발주내역.log` -> `sha256:64063ddbb97618a4252bb67f518f5e681040cb4dfe10f2e9356260511eae5bcf`

## recovery_3

- `지원센터-이의신청.log` -> `sha256:abf579b48cedbe80f02feb10b723de8c5a113ad2477c327a9e8c2f9706a1fd56`
- `은재-응급실통화.log` -> `sha256:3ad522cfe4af0dd5e8ba6d63c3848faa228833f8b0c7344e9b48ebbc368b0bc8`
- `학교-학부모면담.log` -> `sha256:7c9b77f2a5a13019a8cb6b0b0d72a24554872f6238a41e8c70723c2719b68bbc`

## recovery_4

- `태오-헬멧캠-음성.log` -> `sha256:3a368975b3a6b16228a6c056f140c63d16c4d4cfd84a7c782f3b8ff744ac5140`
- `은재-퇴원후-음성일기.log` -> `sha256:245d1670ac230308fbdd83e95d2a252b834d72e1dfc8fc1171023cfcf3dc7fb1`
- `지안-진로상담-메모.log` -> `sha256:6d63697b0657ccb23b2d339cd82783e31b2eacdb927436668092dd422b85e759`

## recovery_5

- `동네비상방-7초후.log` -> `sha256:3a6b5673aae8bc2829fd339e49f1a3aafe9b3855b8e4a92d87eedbc03c1592dc`
- `C17-노드-임시캐시.log` -> `sha256:47585caf1dd054964968a42a6d1bf9d83db58e7e5f8c054780b018a848c2ce16`
- `식당지하-설비점검.log` -> `sha256:4ddb68f2617f9660ce16d4959009a8056ea81f3ee0e965d380a698b015d66433`
- `가족공유함-오류신고.log` -> `sha256:89a63c191f8cbd62cbe7d6f28e92de480dcafe1f141abec54711271c8d302d47`
