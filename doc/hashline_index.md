# HASHLINE INDEX

목적:
- 다른 에이전트가 `src/config/block*.js`의 로그 무결성 값을 빠르게 확인할 수 있도록 인덱스를 제공한다.

검증 규칙:
- `hashline=...` 줄을 제외한 `lines` 본문을 `\n`으로 연결한 payload를 SHA-256 해시한다.
- 기대값은 각 로그의 마지막 `hashline=sha256:...` 값이다.

## recovery_0

- `목적값-행위-개체.log` -> `sha256:f7c23530d18941f0880ab78b0cd4054c414d9509c302ee97306114f9dd887187`
- `도움결과-제약-중첩.log` -> `sha256:d18ab52242d7e90c1fb31661a27d97cb85a451ee2a3cd1a36733dc8206251c1d`
- `설계조건-제약-삼중.log` -> `sha256:251a82dfdc5223700737a70541ced3d7ae68e35bdc3003bf7815137303ae13f6`
- `통합값-두규칙-교차.log` -> `sha256:4d55e74a7a7a850ccab194ab4ffffe703a1b6671432e8da146b71c686fc23920`

## recovery_1

- `관측조건-관계-두개체.log` -> `sha256:8892087c92285bac22874ea183d4458fbe9056272a5a138119c8740bf577605c`
- `자기관측-동일개체.log` -> `sha256:05bc2f91080e527382e92b6a2649378b950e49779a72cf835faae64abe9fae81`
- `정의상태-불가값.log` -> `sha256:123b46bb993b293c00abce6fed7164402f223d54ba323467cca140c37d92b43e`

## recovery_2

- `예측범위-완전성.log` -> `sha256:fd28e208155cb5f713872a1188512005bb5db48f57b5ab0ec3f4fbbec6badfdf`
- `항상안전-상태개체.log` -> `sha256:708f6a946a6ed72e3760eaafaf36dd42fda90ffc39798eba019106857bfd75f6`
- `내부증명-불가값.log` -> `sha256:906f5a91f149528aa2faacdd418efdc16f2e23fb363cef970da7ed3db21c7ce7`

## recovery_3

- `종결조건-기준값.log` -> `sha256:6a42baef726bc58f3c3737307241e48b4cd080d7dbcf6a1faa14f426c34c2aa5`
- `인간기준-일치여부.log` -> `sha256:d7ca359baabc519b6760b126a74e49cdc5f3415438f24ee669db92b22c1d3c53`
- `외부증명-불가값.log` -> `sha256:45f61a4e4dff6fd8c01e675d84718c982773d1c13b4e016ebd72e32b92b0a7ab`

## recovery_4

- `판단필드-상태값.log` -> `sha256:65d8fb5b43ff17cfe3c534ae131cfef4756cb2a02fecbf91ff6212c8f8daa431`
- `가정운용-제약값.log` -> `sha256:e3f0506b80366a706a9a25c2600fe5dc872c8672eaed76a18f62622777e74fea`
- `지속상태-제약값.log` -> `sha256:fd869df20aedec1360869348c7153e050dac4e147731d79c144d2f4550832855`

## recovery_5

- `잔여경로-판정값.log` -> `sha256:c6f90cf7e23389278d9e9a3150ea3cdc4d0069dc1968a172886941fb9ec5147b`
- `실행경로-대상값.log` -> `sha256:fafa2cf21cc77adb81a1cf8728a7a50849f981af5ba17b76f0704ef97f6544c6`
- `기록결정-교차값.log` -> `sha256:45c7123951a1ec01c39c15ae1dfeb892dff37a7787330462a02cb93cf4dce59a`
