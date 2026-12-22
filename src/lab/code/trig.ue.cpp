#include "Engine/World.h"
#include "GameFramework/Actor.h"

// 위아래로 떠다니는 아이템. 1초에 한 번, 20cm씩 흔들린다.
void FloatItem(AActor* Item, const FVector& Base)
{
    const double Time = Item->GetWorld()->GetTimeSeconds();
    const double Height = 20.0 * FMath::Sin(UE_DOUBLE_TWO_PI * Time);
    Item->SetActorLocation(Base + FVector(0, 0, Height));
}

// 원을 그리며 도는 위치. SinCos은 두 값을 한 번에 구한다.
FVector PointOnCircle(const FVector& Center, double Radius, double Degrees)
{
    double S, C;
    FMath::SinCos(&S, &C, FMath::DegreesToRadians(Degrees));
    return Center + FVector(C, S, 0) * Radius;
}

// 포탑이 목표를 보려면 더 돌아야 하는 각도. -180°부터 180°까지다.
double YawToTarget(const AActor* Turret, const FVector& Target)
{
    const FVector To = Target - Turret->GetActorLocation();
    const double Yaw = FMath::RadiansToDegrees(FMath::Atan2(To.Y, To.X));
    return FMath::FindDeltaAngleDegrees(Turret->GetActorRotation().Yaw, Yaw);
}
