# HASHLINE INDEX

목적:
- 다른 에이전트가 `src/config/block*.js`의 로그 무결성 값을 빠르게 확인할 수 있도록 인덱스를 제공한다.

검증 규칙:
- `hashline=...` 줄을 제외한 `lines` 본문을 `\n`으로 연결한 payload를 SHA-256 해시한다.
- 기대값은 각 로그의 마지막 `hashline=sha256:...` 값이다.

## recovery_0

- `지안-식탁-진로표.log` -> `sha256:a39cff09fece72fabadd732612fddb98533b2ab7abcb43baa7dadb26f281748f`
- `구급차07-이송통화.log` -> `sha256:19b4e0c45370ada908f558b6b539f69dd787cd7665fe49da1b894d822a5048f7`
- `B동-대피훈련.log` -> `sha256:8adc81908e3112b403fe4ecd7939cab0725b437d4e223c5139dc1dc54736b195`
- `은재-가족공유-병실.log` -> `sha256:6439e863a5271c69706f811364400e4792ce95182ab7e4d00ede1171eddfe5c5`

## recovery_1

- `졸업앨범-자동편집.log` -> `sha256:9c8d59b0afcf81b4a52e21ff0562b22b6870e830ed7d46d45fbca97d2a38f479`
- `태오-쉼터통화.log` -> `sha256:f50f27137ece06c8bea9dfc87d5bf3254a92c37ceb82dbe0fef4f4e05e5a3082`
- `가족일기-공동편집.log` -> `sha256:f878f2ac1da20cba37bd80ffc5866315b72639eb7946c97ef728553892aa1ecf`

## recovery_2

- `새벽배송-단체통화.log` -> `sha256:6c7bdd50fac6d9ccdee926cbc3d22a318d98ddc66b05a3500ad5a87933fbac36`
- `퇴원상담-투약기.log` -> `sha256:7b75f56984f174f3a40f6ccb9f786ec83bdd2f4685e6e7fa82e9930f1e8c3daf`
- `금요일-발주내역.log` -> `sha256:919963d353be17cd0eee120529897dc61c2ebaa65804b09fde47c195d97b7817`

## recovery_3

- `지원센터-이의신청.log` -> `sha256:64df7395225a08c79ca187a25ac0810773692f6daa66d26c315b45bad683abdc`
- `은재-응급실통화.log` -> `sha256:3ad522cfe4af0dd5e8ba6d63c3848faa228833f8b0c7344e9b48ebbc368b0bc8`
- `학교-시간표공청회.log` -> `sha256:d8adf2f2a12104566e3a7747f5e28ea9fa4b5d2737191ee3b3c3f2eb882186d8`

## recovery_4

- `태오-헬멧캠-음성.log` -> `sha256:3a368975b3a6b16228a6c056f140c63d16c4d4cfd84a7c782f3b8ff744ac5140`
- `은재-투약상담통화.log` -> `sha256:4995d267a894bfe4429cb83f4e544b859cbdce82f47fdaeddff7ed3de8b12a33`
- `진로상담-후속대화.log` -> `sha256:c81fe7f304190d8e27afe3c30857319e40a9f36d92c3c63042593efbabf1d625`

## recovery_5

- `C17-노드-임시캐시.log` -> `sha256:632214652edc70454844175d7862e29fda10f18e8862bd7d523af86ccc5ac0fb`
- `동네비상방-정전제보.log` -> `sha256:f15d52fd278d84080dce9bafc97b409913712e5f324354997633df7f7fffcaf4`
- `식당-알레르기표시문의.log` -> `sha256:ba8df962eb2a1a83b8ef2350462d278c12a44ba4438144e797a45a34345fbe1f`
- `가족공유함-돌봄권한문의.log` -> `sha256:2a23408d9c077389ceb4256b377df782c86a17a166a3eb8819b37b30c40b5c6b`
