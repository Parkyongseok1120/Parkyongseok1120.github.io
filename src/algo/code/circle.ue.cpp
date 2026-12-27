#include "GameFramework/Character.h"
#include "Components/CapsuleComponent.h"

// 공격이 닿는지 본다. 적의 크기를 더해서 큰 적은 더 멀리서도 맞는다.
bool IsInAttackRange(const ACharacter* Self, const ACharacter* Enemy, double Range)
{
    const double Reach = Range
        + Self->GetCapsuleComponent()->GetScaledCapsuleRadius()
        + Enemy->GetCapsuleComponent()->GetScaledCapsuleRadius();

    // 높이는 빼고 바닥에서의 거리만 본다
    return FVector::DistSquared2D(Self->GetActorLocation(), Enemy->GetActorLocation())
        <= FMath::Square(Reach);
}
