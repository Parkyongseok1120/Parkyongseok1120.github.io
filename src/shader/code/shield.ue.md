### 머티리얼

1. Blend Mode를 Translucent나 Additive로, Shading Model을 Unlit으로 바꿉니다. 안쪽 면도 보이게 하려면 Two Sided를 켭니다.
2. `Fresnel` 노드로 가장자리를 만듭니다. 결과를 Opacity와 Emissive Color에 함께 연결합니다.
3. 노이즈 텍스처를 `Panner`로 움직이고, 가운데 값만 남겨 줄무늬로 만들어 더합니다.
4. 맞은 자리에서 픽셀까지의 `Distance`로 고리를 만듭니다.

### 맞은 자리 넘기기

`HitPos`는 Vector Parameter, `HitSpread`는 Scalar Parameter로 만듭니다. 총알이 부딪힌 위치를 보호막의 로컬 좌표로 바꿔 Dynamic Material Instance에 넣고, `HitSpread`를 0에서 1로 올립니다. 여러 발이 동시에 맞으면 자리와 시간을 여러 개 넘겨서 모두 더합니다.

### 땅과 닿는 곳

`DepthFade` 노드를 쓰면 뒤에 있는 물체와의 거리를 알 수 있습니다. 1에서 빼서 더하면 보호막이 땅에 닿는 선이 빛납니다. 이 예제에는 들어 있지 않습니다.
