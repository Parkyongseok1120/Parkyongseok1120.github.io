### 머티리얼

`RotateAboutAxis` 노드에 회전축, 각도, 중심, 위치를 넣고 결과를 `World Position Offset`에 연결합니다. 이 노드는 새 위치가 아니라 옮길 양을 돌려줍니다.

- 각도는 Period가 1이면 1이 한 바퀴입니다.
- 비틀려면 각도에 `LocalPosition`의 Z를 곱한 값을 더합니다.

### 노멀

`World Position Offset`은 위치만 바꿉니다. 노멀도 같은 노드로 한 번 더 돌려서 Normal에 연결하고, Tangent Space Normal을 끕니다.
