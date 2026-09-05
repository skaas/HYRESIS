# HASHLINE INDEX

목적:
- 다른 에이전트가 `src/config/block*.js`의 로그 무결성 값을 빠르게 확인할 수 있도록 인덱스를 제공한다.

검증 규칙:
- `hashline=...` 줄을 제외한 `lines` 본문을 `\n`으로 연결한 payload를 SHA-256 해시한다.
- 기대값은 각 로그의 마지막 `hashline=sha256:...` 값이다.

## recovery_0

- `진로표-가족대화.log` -> `sha256:e0f61b62a70b043be94320d3d43cc44d8ca326a9a6ce58103334dd9f6408591f`
- `구급차-병원이송.log` -> `sha256:9cff8867c8d0c94f986c00ee1d8cbaa685b5f14540c57816868e7c74023454e8`
- `아파트-대피훈련.log` -> `sha256:d8cbf103c2c24cf3bd88368c88a07c091f3f1ffbf63bd4761fd8f7db1e8555e8`
- `병실-전원상담.log` -> `sha256:cae12a5705166955adbbff90b865527e3256e387d6364cbf4192158433bbfe69`

## recovery_1

- `졸업사진-편집대화.log` -> `sha256:8d6567f2c60787e752a647a23e503e805b3617581b83090322f06bfefcd9d0bb`
- `배달쉼터-길이야기.log` -> `sha256:95f43ac40b108651d5b96cea82108d392eac024ae9690bd5dd68be52ad23ecd9`
- `가족일기-저녁대화.log` -> `sha256:00beb57d415d82f02c08238af01f1c8c6d1b9ed1d3302b81b57abbe84031ac8a`

## recovery_2

- `새벽배송-길이야기.log` -> `sha256:d5ac02c138c75fa7e007dca8c61522ffdb39ecc1211c997cf2a1aa52af379385`
- `투약기-퇴원상담.log` -> `sha256:717cad845272cc2ec133808ca85e9d6fe9a5ab95f8077671d8a3c422515972b1`
- `식당-금요일발주.log` -> `sha256:0b7bd42a33f9bb05dc9646f9d3b935d38da5123867b093df38a9fd0e43ced857`

## recovery_3

- `지원센터-신청대화.log` -> `sha256:67594f83b4c1869dc5e5c34fcc35b591661e7f925e998428f8be7fa8bf2a95c4`
- `병원이동-가족대화.log` -> `sha256:3ba38ebecd5de2045cfb7ac510c364f4a14b995247d07cf8f180ca286c2d8e17`
- `학교-시간표대화.log` -> `sha256:f4ed766f9143ab2c250a2419509d5a9af7da542dc264d67eaa7c3272cfb33cca`

## recovery_4

- `배달기사-길선택.log` -> `sha256:9d35be0cbcce21dcbda2082a7d80744c87d712e9b0c319e3edcda1f66dbaed8a`
- `투약기-끄기상담.log` -> `sha256:4b4cb9e91d18ef8c71358ae4f5a4498a108bd649faae089655b638e567b7ae43`
- `진로추천-교실대화.log` -> `sha256:882d7f5dd3c39872965b1925c67e489af198463fad17b28147d58f5a090b9603`

## recovery_5

- `하이레시스-마지막검토.log` -> `sha256:cb1ed2ba50a3ce5f5a5230a300c41c4d5d4d4f4a15101e5d53babb852c16348a`
- `정전뒤-동네대화.log` -> `sha256:62d4aefa4e02d3d56ff88684f320132307a519687364d123936cd044448d8f71`
- `식당-새표시대화.log` -> `sha256:d93b1ab80feafaec5da118aec1894710c543a83373cc0e06e68ae3a8bf89a235`
- `가족공유-돌봄대화.log` -> `sha256:12a5fb6ae8350b2dc2b9fda3775eed3f8ef633aa56758a01c09abe131167677f`
