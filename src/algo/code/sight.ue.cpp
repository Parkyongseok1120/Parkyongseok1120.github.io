#include "Engine/World.h"
#include "GameFramework/Pawn.h"

// 가까운지, 앞에 있는지, 가려지지 않았는지 순서로 본다. 비싼 검사를 맨 뒤에 둔다.
bool CanSee(const APawn* Self, const AActor* Target, double Range, double HalfAngle)
{
    FVector Eye;
    FRotator Look;
    Self->GetActorEyesViewPoint(Eye, Look);

    const FVector To = Target->GetActorLocation() - Eye;
    if (To.SizeSquared() > Range * Range) return false;

    const double Cos = FVector::DotProduct(Look.Vector(), To.GetSafeNormal());
    if (Cos < FMath::Cos(FMath::DegreesToRadians(HalfAngle))) return false;

    FCollisionQueryParams Params(SCENE_QUERY_STAT(EnemySight), false, Self);
    Params.AddIgnoredActor(Target);
    return !Self->GetWorld()->LineTraceTestByChannel(
        Eye, Target->GetActorLocation(), ECC_Visibility, Params);
}
