### 순서를 직접 보기

1. 콘솔에 `ProfileGPU`를 넣거나 Ctrl+Shift+,를 누르면 단계마다 걸린 시간이 나옵니다.
2. `PrePass`, `BasePass`, `Lights`, `Translucency`, `PostProcessing`을 찾아 봅니다. 버전에 따라 이름이 조금 다릅니다.
3. 뷰포트의 `Buffer Visualization`에서 `Base Color`, `World Normal`, `Roughness`를 고르면 G버퍼에 적힌 값을 볼 수 있습니다.

### 머티리얼이 들어가는 단계

| 머티리얼 | 그려지는 단계 |
|---|---|
| `Opaque`, `Masked` | 깊이와 표면 정보 |
| `Translucent`, `Additive` | 반투명 |
| Material Domain이 `Post Process` | 후처리 |
| Material Domain이 `User Interface` | UI |

### 단계 사이에 넣기

후처리 머티리얼의 `Blendable Location`에서 톤 매핑 앞이나 뒤를 고릅니다. C++에서는 `FSceneViewExtensionBase`를 상속해 단계 사이에 직접 만든 패스를 넣습니다.
