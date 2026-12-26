### 머티리얼

기본 머티리얼인 Default Lit은 엔진이 빛을 계산하므로 직접 만들지 않아도 됩니다. 계산을 확인하려면 다음과 같이 만듭니다.

1. Shading Model을 Unlit으로 바꿉니다.
2. `PixelNormalWS`와 빛의 방향을 `DotProduct`에 연결하고 `Saturate`를 거칩니다.
3. `Lerp`의 A에 가장 어두운 밝기, B에 1, Alpha에 그 값을 넣습니다.
4. 색을 곱해 Emissive Color에 연결합니다.

### 빛의 방향

Directional Light가 바라보는 방향은 빛이 나아가는 방향입니다. 부호를 반대로 바꿔야 표면에서 빛으로 가는 방향이 됩니다.
