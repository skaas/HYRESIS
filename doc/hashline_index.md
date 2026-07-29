# HASHLINE INDEX

목적:
- 다른 에이전트가 `src/config/block*.js`의 로그 무결성 값을 빠르게 확인할 수 있도록 인덱스를 제공한다.

검증 규칙:
- `hashline=...` 줄을 제외한 `lines` 본문을 `\n`으로 연결한 payload를 SHA-256 해시한다.
- 기대값은 각 로그의 마지막 `hashline=sha256:...` 값이다.

## recovery_0

- `지안-식탁-진로표.log` -> `sha256:471520dd48c4c5424ff0fb4d4fd3233132963c2bcb9ee2b747a8da1728f04774`
- `구급차07-이송통화.log` -> `sha256:028b71fcd381f2b5be3cbdf0dc9d3151fd1d41079a2e9428b52d3dd123812298`
- `B동-대피훈련.log` -> `sha256:dfb16a1b3371eb44ab29e6417673c86b14ee06dca262c9b1d0746d2b761b5bcc`
- `은재-가족공유-병실.log` -> `sha256:d47656aa85090bd12ff50bc61e85fbe467829f54093fafbbe9eafa395ae71e40`

## recovery_1

- `졸업앨범-자동편집.log` -> `sha256:91524f6fffc39c00b84f77464f825f384e20dcf20c40a2769f225c9de0a13a26`
- `태오-쉼터통화.log` -> `sha256:25b9a10b130b02de1ba413fd7fd274b070e6721ac7dd20940eb7f8f648e49d09`
- `가족일기-공동편집.log` -> `sha256:4059059239412cd993fed6958697180bab23b3fcfac01ce6f458fb767d357804`

## recovery_2

- `새벽배송-단체통화.log` -> `sha256:15e014343ce0c0989ffb841ef134c9e115949f2d74ea203d99b3be895cc00b62`
- `퇴원상담-투약기.log` -> `sha256:7929a9040d508fd43fc158a9066385a84b099796db6d53d38535a45c151824e5`
- `금요일-발주내역.log` -> `sha256:c7cf0fc05445fba4f6394337efb40bade3e8ccba6683355a5f241e1ef48d034f`

## recovery_3

- `지원센터-이의신청.log` -> `sha256:21c3d1c8b35952ef5403b0edf252d7af1de78b94a30986cb6d23fa9812b803a0`
- `은재-응급실통화.log` -> `sha256:2e4137a51b2943d539e8ea3809a50d38a794951e92316f286da000a6914c6e2e`
- `학교-학부모면담.log` -> `sha256:ffa31d3edfc433e8402b80263c248ccb9fef5b72ff33b243157baf7ade5e9094`

## recovery_4

- `태오-헬멧캠-음성.log` -> `sha256:ce6ceaf51c26d51c1ae2257c1a63d72e66fb5aee60f9676b16b6f63b0aa4943e`
- `은재-퇴원후-음성일기.log` -> `sha256:68cd8d48d73d7b65d5c2a86d18c6a1c20c7715a3ed358fab6939a24289486bac`
- `지안-진로상담-메모.log` -> `sha256:981173e867a7be910c8ba352244c259fcccd12ad581249da434754f0d3728d77`

## recovery_5

- `동네비상방-7초후.log` -> `sha256:30f802c1dc0a7e77ab684175f85e3cee8d03a32eeef2ab4c2c59fcddcb9cb15e`
- `식당지하-설비점검.log` -> `sha256:bbd3dc397eda5e3a4a29a76181af3c477ae574e3ca897df9df741f9e869f35b2`
- `가족공유함-오류신고.log` -> `sha256:4980f6b06f45abbf6a532c0d3e004270d0b313ef31e7e2f077b0be610a5a12c1`
