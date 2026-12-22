#include "Curves/CurveFloat.h"
#include "GameFramework/Actor.h"

// 프레임마다 움직인 거리를 더해 이동 거리를 잰다.
double AddDistance(double Total, const AActor* Actor, double DeltaTime)
{
    return Total + Actor->GetVelocity().Size() * DeltaTime;
}

// 초당 피해량 커브의 총 피해량. 커브 아래의 넓이를 사다리꼴로 구한다.
double TotalDamage(const UCurveFloat* DamagePerSecond, double Seconds)
{
    constexpr int32 Count = 64;
    const double Width = Seconds / Count;
    double Sum = (DamagePerSecond->GetFloatValue(0)
                + DamagePerSecond->GetFloatValue(Seconds)) / 2;
    for (int32 I = 1; I < Count; ++I)
        Sum += DamagePerSecond->GetFloatValue(I * Width);
    return Sum * Width;
}

// 프레임 시간이 달라도 1초에 PerSecond만큼 쌓인다.
float Recharge(float Energy, float PerSecond, float Max, float DeltaTime)
{
    return FMath::Min(Energy + PerSecond * DeltaTime, Max);
}
