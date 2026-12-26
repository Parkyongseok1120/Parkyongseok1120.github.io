### 머티리얼

1. `Absolute World Position`의 X에 촘촘한 정도를 곱하고, `Time`에 빠르기를 곱한 값을 뺍니다.
2. `Sine` 노드를 거칩니다. 이 노드는 Period가 1이라서 입력이 1 늘 때마다 한 바퀴를 돕니다. 라디안으로 넣으려면 Period를 6.283으로 바꿉니다.
3. 높이를 곱해 `(0, 0, 결과)`를 World Position Offset에 연결합니다.

### 노멀

World Position Offset은 위치만 옮깁니다. 노멀은 코드와 같은 식으로 구해서 Normal에 연결하고, Tangent Space Normal을 끕니다.

### 알아 둘 점

- 충돌은 움직이지 않습니다. 물에 뜨는 물체는 CPU에서 같은 식으로 높이를 구합니다.
- 컬링은 원래 크기로 합니다. 많이 움직이는 메시는 Bounds Scale을 키워야 화면 가장자리에서 사라지지 않습니다.
