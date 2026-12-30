### 머티리얼

1. Shading Model을 Unlit으로 바꿉니다. 그림에 빛이 이미 그려져 있어서 빛을 또 계산하지 않습니다.
2. `PixelNormalWS`를 `TransformVector` 노드에 넣고, World Space에서 View Space로 바꿉니다.
3. 결과의 R과 G에 0.5를 곱하고 0.5를 더합니다. G는 부호를 먼저 바꿉니다.
4. 이 값을 맷캡 텍스처의 UV에 연결하고, 색을 Emissive Color에 연결합니다.

### 텍스처

- Tiling Method를 X와 Y 모두 Clamp로 바꿉니다. 반복하면 가장자리에 반대쪽 색이 섞입니다.
- 공이 그림에 꽉 차야 합니다. 공 바깥도 가까운 색으로 채워 두면 테두리가 깨끗합니다.

### 그림 구하기

DCC 도구에서 공에 재질을 입히고 정면에서 렌더링하면 됩니다. ZBrush와 Blender에는 조각할 때 쓰는 맷캡이 들어 있습니다. 게임에 넣기 전에 배포해도 되는지 확인합니다.
