#include "GameFramework/Actor.h"

// 적이 시야각 안에 있는지
bool CanSee(const AActor* Me, const AActor* Enemy, double FovDegrees)
{
    const FVector To =
        (Enemy->GetActorLocation() - Me->GetActorLocation()).GetSafeNormal();
    const double CosHalf =
        FMath::Cos(FMath::DegreesToRadians(FovDegrees / 2));
    return FVector::DotProduct(Me->GetActorForwardVector(), To) >= CosHalf;
}

// 등 뒤 공격인지. 두 사람이 같은 쪽을 보고 있으면 내적이 양수다.
bool IsBackAttack(const AActor* Attacker, const AActor* Victim)
{
    return FVector::DotProduct(Attacker->GetActorForwardVector(),
                               Victim->GetActorForwardVector()) > 0.5;
}

// 벽을 따라 미끄러지는 속도. 법선 방향의 성분만 뺀다.
FVector SlideAlong(const FVector& Velocity, const FHitResult& Wall)
{
    return FVector::VectorPlaneProject(Velocity, Wall.ImpactNormal);
}

// 언리얼의 메시는 꼭짓점을 반대로 감아서 외적의 순서도 반대로 쓴다.
FVector FaceNormal(const FVector& A, const FVector& B, const FVector& C)
{
    return FVector::CrossProduct(C - A, B - A).GetSafeNormal();
}
