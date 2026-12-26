### 머티리얼

1. `TexCoord`와 `Constant2Vector` (0.5, 0.5)를 `Distance` 노드에 연결합니다. 중심에서 떨어진 거리가 나옵니다.
2. `SmoothStep` 노드의 Min에 반지름, Max에 반지름 + 흐리는 폭, Value에 거리를 넣습니다.
3. `OneMinus`로 뒤집으면 안쪽이 1, 바깥쪽이 0입니다.
4. 그 값을 `Lerp`의 Alpha에 넣어 두 색 가운데 하나를 고릅니다.

### 준비된 노드

`RadialGradientExponential` 함수도 가운데가 밝은 원을 만듭니다. 모양이 만들어지는 과정을 알고 나서 쓰면 값을 고치기 쉽습니다.
