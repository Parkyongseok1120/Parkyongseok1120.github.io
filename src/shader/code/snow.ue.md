### 머티리얼

1. `VertexNormalWS`에 `ComponentMask`를 붙여 B만 남깁니다. 위쪽을 보는 정도입니다.
2. `SmoothStep`의 Value에 연결하고 Min과 Max에 기준보다 조금 작은 값과 큰 값을 넣습니다.
3. 결과를 `Lerp`의 Alpha에 연결해 원래 색과 눈의 색을 섞습니다.

### 노멀맵까지 따라가게 하려면

`VertexNormalWS`를 `PixelNormalWS`로 바꾸면 노멀맵의 작은 홈에도 눈이 쌓입니다. 이 노드의 결과를 다시 Normal에 연결할 수는 없습니다.
