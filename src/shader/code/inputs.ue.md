### 언리얼의 이름

- 코드에 적은 값은 `Constant` 노드입니다. 바꾸면 셰이더를 다시 컴파일합니다.
- CPU가 보내는 값은 `Scalar Parameter`와 `Vector Parameter`입니다. 머티리얼 인스턴스에서 바꾸면 컴파일하지 않습니다.
- 꼭짓점에서 온 값은 `TexCoord`, `VertexColor`, `PixelNormalWS` 같은 노드입니다.

### 게임 코드에서 바꾸기

```cpp
UMaterialInstanceDynamic* Dynamic = Mesh->CreateDynamicMaterialInstance(0);
Dynamic->SetVectorParameterValue(TEXT("BaseColor"), FLinearColor(1.0f, 0.5f, 0.2f));
```

파라미터의 이름이 머티리얼과 다르면 오류 없이 아무 일도 일어나지 않습니다.
