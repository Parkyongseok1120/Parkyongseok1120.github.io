### 머티리얼

1. Shading Model을 Unlit으로 바꿉니다. 빛을 계산하지 않아서 넣은 색이 그대로 나옵니다.
2. `Constant3Vector` 노드에 색을 넣고 Emissive Color에 연결하면 한 가지 색이 됩니다.
3. `TexCoord` 노드가 `uv`입니다. `ComponentMask`로 R만 꺼내면 가로 위치, G만 꺼내면 세로 위치입니다.
4. 두 값을 `AppendVector`로 묶고 파랑으로 쓸 0을 하나 더 묶어 Emissive Color에 연결합니다.

### 색이 다르게 보이는 이유

언리얼은 화면에 내보내기 전에 밝기를 한 번 더 바꿉니다. 그래서 이 페이지와 똑같은 숫자를 넣어도 조금 다르게 보입니다.
