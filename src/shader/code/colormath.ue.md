### 노드

- `Multiply`는 곱하기, `Add`는 더하기입니다.
- `OneMinus`는 1에서 뺍니다.
- `Saturate`는 0~1 밖을 자릅니다.
- `ConstantBiasScale`은 먼저 더하고 나중에 곱합니다. Bias 1, Scale 0.5를 넣으면 −1~1이 0~1로 바뀝니다.

### 1보다 큰 값

Emissive Color에 1보다 큰 값을 넣으면 화면에서는 잘려 보여도 값은 남습니다. 블룸이 켜져 있으면 그 값만큼 주변으로 빛이 번집니다.
