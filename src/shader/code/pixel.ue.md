### 머티리얼

1. Shading Model을 Unlit으로 바꿉니다. 빛을 계산하지 않아서 넣은 색이 그대로 나옵니다.
2. `TexCoord` 노드가 `uv`입니다. `ComponentMask`로 R만 꺼내면 `uv.x`, G만 꺼내면 `uv.y`입니다.
3. `AppendVector`로 빨강, 초록, 파랑을 묶어 Emissive Color에 연결합니다.

`Custom` 노드에는 `PSMain` 안에 적는 코드를 넣습니다. 함수의 처음과 끝은 언리얼이 만들어 줍니다.

### 값을 확인하는 방법

궁금한 값을 Emissive Color에 연결하면 색으로 보입니다. 검으면 0 이하, 하야면 세 성분이 모두 1 이상입니다.
