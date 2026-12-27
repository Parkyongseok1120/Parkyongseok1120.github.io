### 노드로 바꿔 읽기

- `uv.x`는 `TexCoord`에 `ComponentMask`를 연결해 R만 꺼낸 것입니다.
- `1 - x`는 `OneMinus`입니다.
- `step(0.5, x)`는 `Step`입니다.
- `frac(x * 4)`는 `Multiply` 다음에 `Frac`입니다.
- `length(uv - 0.5)`는 `Distance`에 `TexCoord`와 (0.5, 0.5)를 넣은 것입니다.
- `abs(x)`는 `Abs`입니다.

### 코드를 그대로 쓰려면

`Custom` 노드를 쓰면 HLSL을 직접 적을 수 있습니다. 마지막 줄에 `return`으로 결과를 돌려줍니다.
