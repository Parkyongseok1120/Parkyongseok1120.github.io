### 두 위치를 얻는 노드

1. 월드 위치는 `Absolute World Position`입니다.
2. 로컬 위치는 `TransformPosition`에 월드 위치를 넣고 Source를 Absolute World Space, Destination을 Local Space로 둡니다.

### 색으로 볼 때

언리얼의 1은 1cm라서 위치를 그대로 색에 넣으면 거의 모두 0이거나 1보다 큽니다. 물체의 크기로 나눈 다음 Emissive Color에 연결합니다. Shading Model을 Unlit으로 두면 빛의 영향을 받지 않습니다.
