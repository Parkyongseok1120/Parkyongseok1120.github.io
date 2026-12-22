#include "GameFramework/Actor.h"

// 목표를 쫓아간다. VInterpConstantTo는 목표를 지나치지 않는다.
void Chase(AActor* Enemy, const AActor* Target, float Speed, float DeltaTime)
{
    const FVector From = Enemy->GetActorLocation();
    const FVector To = Target->GetActorLocation();
    Enemy->SetActorLocation(
        FMath::VInterpConstantTo(From, To, DeltaTime, Speed));
}

// 같은 계산을 풀어 쓴 것. 크기가 0이면 GetSafeNormal이 영벡터를 준다.
FVector ChaseStep(FVector From, FVector To, double Speed, double DeltaTime)
{
    const FVector Direction = (To - From).GetSafeNormal();
    return Direction * Speed * DeltaTime;
}

// 거리를 비교만 할 때는 제곱끼리 비교해 제곱근 계산을 줄인다.
bool IsInRange(const AActor* A, const AActor* B, double Range)
{
    return FVector::DistSquared(A->GetActorLocation(), B->GetActorLocation())
        <= FMath::Square(Range);
}
