### 머티리얼

1. `TextureSample` 노드에 그림을 고르고 Base Color에 연결합니다.
2. `TexCoord` 노드의 UTiling과 VTiling이 `Tiling`입니다. TextureSample의 UVs에 연결합니다.
3. 그림을 흘리려면 `Panner` 노드를 사이에 넣습니다. 시간에 속도를 곱해 `Offset`을 만들어 줍니다.

### 반복할지 정하는 곳

텍스처를 열면 X-axis Tiling Method와 Y-axis Tiling Method가 있습니다. Wrap은 반복하고, Clamp는 1을 넘으면 가장자리 색을 계속 씁니다.
