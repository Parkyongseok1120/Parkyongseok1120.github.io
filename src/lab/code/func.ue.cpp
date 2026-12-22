#include "Components/SceneComponent.h"
#include "Curves/CurveFloat.h"

// 문을 1.6초 동안 연다. Elapsed는 열리기 시작한 뒤로 흐른 시간이다.
void OpenDoor(USceneComponent* Door, float Elapsed)
{
    const float T = FMath::Clamp(Elapsed / 1.6f, 0.f, 1.f);
    const float Alpha = FMath::SmoothStep(0.f, 1.f, T);
    Door->SetRelativeLocation(FVector(0, 0, FMath::Lerp(0.f, 300.f, Alpha)));
}

// 천천히 출발하는 이징. 지수를 2로 넣으면 T²과 같다.
float EaseInHeight(float T)
{
    return FMath::InterpEaseIn(0.f, 300.f, T, 2.f);
}

// 에디터에서 그린 커브를 함수로 쓴다. 디자이너가 값을 바꿀 수 있다.
float HeightFromCurve(const UCurveFloat* Curve, float Elapsed)
{
    return Curve ? Curve->GetFloatValue(Elapsed) : 0.f;
}
