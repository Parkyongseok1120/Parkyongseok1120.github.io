### 머티리얼

1. Material Domain을 `Post Process`로 바꿉니다.
2. `SceneTexture` 노드에서 `PostProcessInput0`을 고르면 다 그려진 화면의 색이 나옵니다.
3. 흑백은 `Desaturation` 노드의 Fraction에 `Gray`를 연결합니다.
4. 화면의 자리는 `ScreenPosition`의 ViewportUV를 씁니다.

### 화면에 적용하기

`Post Process Volume`의 Post Process Materials에 머티리얼 인스턴스를 넣습니다. 맵 전체에 쓰려면 Infinite Extent를 켭니다. 가장자리를 어둡게만 할 때는 볼륨에 있는 Vignette Intensity로 충분합니다.
