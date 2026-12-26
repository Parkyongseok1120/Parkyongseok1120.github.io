### 머티리얼

1. 텍스처를 열어 Compression Settings가 `Normalmap`인지 확인합니다. 그러면 sRGB도 꺼집니다.
2. `TextureSample`의 Sampler Type이 Normal인지 보고 머티리얼의 `Normal`에 연결합니다. 0~1을 −1~1로 되돌리고 월드로 옮기는 계산은 엔진이 합니다.
3. 요철을 약하게 하려면 `FlattenNormal`을 사이에 넣습니다.

### 요철이 반대로 보일 때

언리얼은 DirectX 방식의 노멀맵을 씁니다. OpenGL 방식으로 만든 그림이면 텍스처의 `Flip Green Channel`을 켭니다.
