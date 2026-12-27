### 머티리얼

1. `Time`에 빠르기를 곱하고 `Absolute World Position`의 Y에 곱한 값을 뺀 다음 `Sine`에 연결합니다.
2. 거리와 가중치를 곱해 `(0, 결과, 0)`을 `World Position Offset`에 연결합니다.
3. 가중치는 `TexCoord`의 V를 뒤집어 만들거나, 꼭짓점에 칠한 색을 `VertexColor`로 읽습니다.

`SimpleGrassWind` 노드를 쓰면 세기, 가중치, 빠르기만 넣어도 비슷하게 흔들립니다.

### 알아 둘 점

많이 움직이는 풀은 폴리지 설정의 `World Position Offset Disable Distance`로 멀리 있을 때 멈추게 해서 비용을 줄입니다.
