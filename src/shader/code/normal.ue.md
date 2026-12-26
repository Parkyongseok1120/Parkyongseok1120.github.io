### 노드

- `VertexNormalWS`는 메시에 저장된 노멀을 월드 기준으로 바꾼 값입니다.
- `PixelNormalWS`는 노멀맵까지 적용한 노멀입니다.

### 색으로 보기

1. 머티리얼의 Shading Model을 Unlit으로 바꿉니다.
2. `VertexNormalWS`에 0.5를 곱하고 0.5를 더합니다.
3. 결과를 Emissive Color에 연결합니다.

`VertexNormalWS`를 그대로 연결하면 음수 방향을 보는 면이 검게 보입니다.

### 화면 전체에서 보기

뷰포트의 보기 모드에서 Buffer Visualization의 World Normal을 고르면 모든 물체의 월드 노멀을 색으로 볼 수 있습니다.
