### 노드로 바꿔 읽기

`World Position Offset`에는 옮길 양만 넣으므로, 새 위치에서 원래 위치를 뺀 값을 연결합니다.

- `p.z += 0.5`는 `(0, 0, 50)`입니다. 언리얼의 단위는 cm입니다.
- `p *= 0.5`는 `LocalPosition`에 -0.5를 곱한 값입니다.
- `p += normalOS * 0.3`은 `VertexNormalWS`에 거리를 곱한 값입니다.

`LocalPosition`으로 구한 값은 `TransformVector`로 로컬에서 월드로 바꾼 다음 연결합니다.
