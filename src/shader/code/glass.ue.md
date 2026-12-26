### 머티리얼

1. Blend Mode를 `Translucent`로 바꾸면 Opacity 입력이 켜집니다.
2. 유리처럼 반사가 중요하면 Lighting Mode를 `Surface ForwardShading`으로 바꿔 봅니다. 보기는 좋아지지만 비용이 늘어납니다.

### 순서가 틀릴 때

엔진은 물체마다 카메라까지의 거리를 재서 먼 것부터 그립니다. 큰 물체끼리 겹쳐 순서가 틀리면 컴포넌트의 `Translucency Sort Priority`를 올려 나중에 그리게 합니다.

### 반투명을 쓰지 않는 방법

나뭇잎처럼 구멍만 필요하면 `Masked`를 씁니다. `DitherTemporalAA`를 Opacity Mask에 연결하면 점을 골라 버려 반투명처럼 보입니다.
