### 머티리얼

1. `Fresnel` 노드를 놓습니다. 노멀과 카메라 방향을 비교하는 계산이 들어 있습니다.
2. ExponentIn에 이 예제의 `RimPower`를 넣습니다.
3. BaseReflectFractionIn은 0으로 둡니다. 기본값은 0.04라서 정면에도 색이 조금 남습니다.
4. 결과에 색과 세기를 곱해 Emissive Color에 연결합니다.

### 노멀맵

`Fresnel`의 Normal 입력을 비워 두면 머티리얼에 연결한 노멀맵까지 반영됩니다. 매끈한 테두리만 필요하면 `VertexNormalWS`를 연결합니다.

### 게임에서 켜고 끄기

세기를 Scalar Parameter로 만들고 Dynamic Material Instance에서 값을 바꿉니다. 맞은 순간이나 고를 수 있는 물체를 표시할 때 씁니다.
