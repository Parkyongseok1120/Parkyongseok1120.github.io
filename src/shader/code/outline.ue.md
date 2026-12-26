### 메시를 하나 더 그리는 방법

1. 같은 메시를 쓰는 컴포넌트를 하나 더 붙입니다. 스켈레탈 메시라면 Set Leader Pose Component로 원래 메시의 자세를 따라가게 합니다.
2. 외곽선용 머티리얼은 Shading Model을 Unlit, Blend Mode를 Masked로 두고 Two Sided를 켭니다.
3. `VertexNormalWS`에 두께를 곱해 World Position Offset에 연결합니다.
4. `TwoSidedSign`에 -1을 곱해 Opacity Mask에 연결합니다. 앞면이 버려지고 뒷면만 남습니다.

### 화면에서 찾는 방법

포스트 프로세스 머티리얼에서 옆 픽셀과 깊이나 노멀을 비교해, 차이가 큰 곳에 선을 긋습니다. 메시를 더 그리지 않고 안쪽 모서리에도 선이 생깁니다. 특정 물체에만 넣을 때는 Custom Depth를 켠 물체만 비교합니다.
