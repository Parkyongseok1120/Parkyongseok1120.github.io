#include "GameFramework/Actor.h"

// 사거리 판정. DistSquared는 제곱근을 구하지 않는다.
bool IsInRange(const AActor* A, const AActor* B, double Range)
{
    return FVector::DistSquared(A->GetActorLocation(), B->GetActorLocation())
        <= FMath::Square(Range);
}

// 높이를 빼고 재면 계단 위의 적도 같은 사거리로 판정한다.
// 층이 다른 적은 높이 차이로 따로 거른다.
bool IsInMeleeRange(const AActor* A, const AActor* B, double Range, double MaxHeight)
{
    const FVector PA = A->GetActorLocation();
    const FVector PB = B->GetActorLocation();
    return FVector::DistSquaredXY(PA, PB) <= FMath::Square(Range)
        && FMath::Abs(PB.Z - PA.Z) <= MaxHeight;
}

// 길이가 1을 넘을 때만 1로 줄인다.
FVector2D ClampInput(const FVector2D& Input)
{
    return Input.SizeSquared() > 1.0 ? Input.GetSafeNormal() : Input;
}

// 거리의 제곱이 가장 작은 적을 고른다.
AActor* FindNearest(const AActor* From, const TArray<AActor*>& Enemies)
{
    AActor* Best = nullptr;
    double BestSquared = TNumericLimits<double>::Max();
    for (AActor* Enemy : Enemies)
    {
        if (!Enemy) continue;
        const double D = From->GetSquaredDistanceTo(Enemy);
        if (D < BestSquared) { BestSquared = D; Best = Enemy; }
    }
    return Best;
}
