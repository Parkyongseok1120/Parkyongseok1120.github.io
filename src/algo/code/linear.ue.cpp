#include "GameFramework/Actor.h"

// 사정거리 안에서 가장 가까운 액터. 없으면 nullptr이다.
AActor* FindNearest(const TArray<AActor*>& Actors, const FVector& From, double Range)
{
    AActor* Best = nullptr;
    double BestSquared = Range * Range;     // 이보다 멀면 고르지 않는다
    for (AActor* Actor : Actors)
    {
        if (!IsValid(Actor)) continue;
        const double Squared = FVector::DistSquared(Actor->GetActorLocation(), From);
        if (Squared <= BestSquared)
        {
            BestSquared = Squared;
            Best = Actor;
        }
    }
    return Best;
}

// 조건에 맞는 첫 번째 칸은 함수로 찾는다.
int32 FirstEmptySlot(const TArray<FName>& Slots)
{
    return Slots.IndexOfByPredicate([](FName Item) { return Item.IsNone(); });
}
