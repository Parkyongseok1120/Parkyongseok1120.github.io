### 머티리얼

1. `Distance` 노드에 `TexCoord`와 (0.5, 0.5)를 넣으면 거리가 나옵니다.
2. `SmoothStep`의 Min에 반지름, Max에 반지름과 경계 폭을 더한 값, Value에 거리를 넣습니다.
3. `OneMinus`로 뒤집으면 안쪽이 1입니다.
4. `Lerp`의 A에 배경색, B에 원의 색, Alpha에 마스크를 연결합니다.

HLSL의 `lerp`에서 세 번째 값을 언리얼은 Alpha라고 적습니다. 불투명도와는 상관이 없습니다.

### 미리 만들어 둔 함수

`RadialGradientExponential`과 `SphereMask`가 같은 일을 합니다. 직접 만들어 본 다음 쓰면 값의 뜻을 알기 쉽습니다.
