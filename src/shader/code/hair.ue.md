### 금속의 결

Default Lit 머티리얼에 `Anisotropy`와 `Tangent` 입력이 있습니다. Anisotropy를 −1과 1 사이로 정하면 하이라이트가 결을 따라 길어집니다. 프로젝트 설정의 Anisotropic BRDF가 켜져 있어야 하고, 프로젝트에 따라 비용이 늘어납니다.

### 머리카락

Shading Model을 Hair로 바꾸면 언리얼이 머리카락에 맞는 식으로 빛을 계산합니다. 이 예제보다 자세한 식이라서 색이 섞인 두 번째 하이라이트와 뒤에서 비치는 빛까지 나옵니다.

### 만화풍 머리카락

이 예제의 식을 직접 쓰려면 다음처럼 만듭니다.

1. `VertexTangentWS`나 결 방향을 그려 둔 플로우 맵으로 T를 구합니다.
2. H와의 dot을 제곱해 1에서 빼고, 제곱근을 구합니다.
3. 결마다 다른 값을 담은 회색 텍스처로 T를 노멀 쪽으로 기울입니다.
4. Emissive Color에 더합니다. 빛의 방향은 Material Parameter Collection으로 넘깁니다.
