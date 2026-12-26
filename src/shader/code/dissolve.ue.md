### 머티리얼

1. Blend Mode를 Masked로 바꿉니다. 안쪽이 보이게 하려면 Two Sided를 켭니다.
2. 노이즈 텍스처를 읽고 `Amount`를 뺀 값을 Opacity Mask에 연결합니다.
3. Opacity Mask Clip Value를 0으로 바꿉니다. 기본값은 0.3333입니다.
4. 노이즈 값이 `Amount + EdgeWidth`보다 작은 곳에 테두리 색을 곱해 Emissive Color에 연결합니다.

### 노이즈

이 예제는 노이즈를 셰이더에서 계산합니다. 게임에서는 미리 만든 노이즈 텍스처를 읽는 편이 쌉니다. 언리얼의 `Noise` 노드도 계산으로 만드는 방식이라 비용을 확인하고 씁니다.

### 게임에서 움직이기

`Amount`를 Scalar Parameter로 만들고, 죽은 순간부터 타임라인이나 틱에서 0에서 1로 올립니다.
