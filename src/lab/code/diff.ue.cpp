#include "Curves/CurveFloat.h"
#include "GameFramework/Actor.h"

// 위치를 직접 옮기는 액터의 속도. 두 프레임의 위치 차이로 구한다.
struct FSpeedometer
{
    FVector Previous = FVector::ZeroVector;
    bool bReady = false;

    FVector Update(const AActor* Actor, double DeltaTime)
    {
        const FVector Now = Actor->GetActorLocation();
        const FVector Velocity = bReady && DeltaTime > 0
            ? (Now - Previous) / DeltaTime : FVector::ZeroVector;
        Previous = Now;
        bReady = true;
        return Velocity;
    }
};

// 커브의 한 지점에서 잰 기울기
float CurveSlope(const UCurveFloat* Curve, float Time)
{
    constexpr float H = 0.001f;
    return (Curve->GetFloatValue(Time + H) - Curve->GetFloatValue(Time - H))
         / (2 * H);
}

// 부드럽게 출발하고 멈추는 이동에서 가장 빠를 때의 속력.
// SmoothStep의 미분 6T(1 - T)는 T가 0.5일 때 1.5로 가장 크다.
double PeakSpeed(double Distance, double Seconds)
{
    return 1.5 * Distance / Seconds;
}
