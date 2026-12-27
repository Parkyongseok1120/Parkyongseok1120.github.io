### 깊이 보기

뷰포트의 보기 모드에서 `Buffer Visualization`의 `Scene Depth`를 고르면 이 그림과 같은 화면이 나옵니다. 머티리얼에서는 `SceneDepth` 노드로 적힌 거리를 읽고, `PixelDepth` 노드로 지금 픽셀의 거리를 읽습니다.

### 앞뒤가 이상할 때

- 바닥에 붙인 그림이 지직거리면 조금 띄우거나 `Decal`로 바꿉니다.
- 멀리 있는 면이 지직거리면 프로젝트 설정의 `Near Clip Plane`을 키워 봅니다. 기본값은 10cm입니다.
- 벽에 가려져도 보여야 하는 표시는 반투명 머티리얼의 `Disable Depth Test`를 켭니다.

### 벽 뒤의 실루엣

메시의 `Render CustomDepth Pass`를 켜면 그 물체의 깊이만 따로 적힙니다. 후처리 머티리얼에서 `CustomDepth`와 `SceneDepth`를 비교하면 가려진 부분을 찾을 수 있습니다.
