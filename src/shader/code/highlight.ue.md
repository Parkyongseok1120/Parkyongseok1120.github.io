### 기본 머티리얼에서는

`Default Lit`은 하이라이트를 직접 계산합니다. `Roughness`를 낮추면 하이라이트가 작고 밝아지고, 높이면 넓고 흐려집니다. 이 예제의 날카로움과 방향이 반대입니다.

### 직접 만들 때

1. Shading Model을 `Unlit`으로 둡니다.
2. 빛의 방향은 벡터 파라미터로 넘기고, 카메라 쪽 방향은 `CameraVectorWS`를 씁니다.
3. 둘을 더해 `Normalize`하고 `VertexNormalWS`와 `DotProduct`로 비교합니다.
4. `Saturate`와 `Power`를 거쳐 원래 색에 더한 다음 Emissive Color에 연결합니다.
