### 머티리얼

1. `HitTime`을 Scalar Parameter로 만들고 `Duration`으로 나눕니다.
2. `OneMinus`와 `Saturate`를 거치면 맞은 순간에 1, 시간이 지나면 0이 됩니다.
3. 그 값에 번쩍임 색을 곱해 Emissive Color에 연결합니다. Base Color는 그대로 둡니다.

### 게임 코드

맞은 순간에 시각을 적어 두고, 틱에서 `지금 시각 - 맞은 시각`을 다이내믹 머티리얼 인스턴스의 `SetScalarParameterValue`로 넘깁니다. 번쩍임이 끝나면 넘기는 것을 멈춥니다.

### 여러 캐릭터가 함께 맞을 때

머티리얼 인스턴스를 캐릭터마다 만들지 않으면 한 명만 맞아도 모두 번쩍입니다. Custom Primitive Data를 쓰면 머티리얼을 나누지 않고 값만 따로 넣을 수 있습니다.
