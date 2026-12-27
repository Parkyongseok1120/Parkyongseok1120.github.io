### 메시의 값 보기

스태틱 메시 에디터의 `Normals`, `UV`, `Vert Colors` 버튼으로 꼭짓점에 저장된 값을 볼 수 있습니다. 꼭짓점의 수는 뷰포트 왼쪽 위에 나옵니다.

### 머티리얼에서 읽는 노드

- 노멀은 `VertexNormalWS`
- UV는 `TexCoord`
- 꼭짓점의 색은 `VertexColor`

화면의 자리는 엔진이 계산합니다. 머티리얼에서는 더할 값만 `World Position Offset`에 넣습니다.
