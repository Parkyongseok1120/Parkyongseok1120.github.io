### 맵 전체의 안개

`Exponential Height Fog` 액터를 놓습니다. Fog Density가 짙기, Fog Height Falloff가 위로 갈수록 옅어지는 빠르기입니다. 거리와 높이를 함께 계산합니다.

### 머티리얼 하나에만 넣을 때

1. 거리는 `Absolute World Position`과 `Camera Position`을 `Distance` 노드에 연결해 구합니다.
2. 시작 거리를 빼고 두 거리의 차이로 나눈 다음 `Saturate`를 거쳐 `Lerp`의 Alpha에 연결합니다.
3. 언리얼의 1은 1cm이므로 10m에서 시작하면 1000을 뺍니다.
