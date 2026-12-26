### 머티리얼

1. Shading Model을 Unlit으로 바꿉니다.
2. 빛의 방향을 Material Parameter Collection에 넣고 머티리얼에서 읽습니다.
3. `PixelNormalWS`와 빛의 방향을 `DotProduct`로 비교합니다. 0.5를 곱하고 0.5를 더합니다.
4. 단계 수를 곱하고 `Floor`를 거친 다음, `단계 수 - 1`로 나눕니다.
5. 그 값을 `Lerp`의 Alpha에 넣어 두 색을 섞고 Emissive Color에 연결합니다.

### 빛의 방향

Directional Light가 바라보는 방향은 빛이 나아가는 방향입니다. 부호를 반대로 바꿔야 표면에서 빛으로 가는 방향이 됩니다.

### 알아 둘 점

Unlit 머티리얼은 다른 물체가 드리운 그림자를 받지 않습니다. 그림자까지 끊어서 보이게 하려면 포스트 프로세스 머티리얼에서 화면 전체의 밝기를 끊거나, 엔진에 셰이딩 모델을 더합니다.
