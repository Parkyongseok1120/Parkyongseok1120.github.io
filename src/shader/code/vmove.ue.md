### 머티리얼

`World Position Offset`에는 새 위치가 아니라 더할 양을 넣습니다.

- 위로 옮기려면 `(0, 0, 50)`을 연결합니다. 단위는 cm입니다.
- 크기를 바꾸려면 `LocalPosition`에 `크기 - 1`을 곱하고, `TransformVector`로 로컬에서 월드로 바꿔 연결합니다.

### 액터의 Transform과 다른 점

액터를 옮기면 충돌도 같이 옮겨 갑니다. `World Position Offset`은 보이는 자리만 바꿉니다.
