### 기본 재질에서는 이미 계산됨

Default Lit 머티리얼은 빛을 계산할 때 프레넬을 함께 구합니다. Metallic과 Roughness, Specular만 정하면 되고 같은 식을 다시 넣지 않습니다. Specular의 기본값 0.5가 이 예제의 `F0` 0.04입니다.

### 직접 섞어야 할 때

1. 빛을 계산하지 않는 Unlit 머티리얼을 만듭니다.
2. `ReflectionVectorWS`를 큐브맵 텍스처 샘플의 UV에 연결합니다.
3. `Fresnel` 노드의 ExponentIn에 5, BaseReflectFractionIn에 `F0`을 넣습니다.
4. `Lerp`의 A에 물체의 색, B에 큐브맵의 색, Alpha에 Fresnel을 연결합니다.

### 물 표면

물은 큐브맵만 읽으면 가까운 건물이 비치지 않습니다. 언리얼 5에서는 Lumen 반사를, 가벼운 게임에서는 Screen Space Reflection이나 Planar Reflection을 같이 씁니다. Planar Reflection은 화면을 한 번 더 그려서 비쌉니다.
