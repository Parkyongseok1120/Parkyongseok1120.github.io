#include "GameFramework/Actor.h"

// 가까운 적의 짝을 센다. 적이 N명이면 N(N - 1) / 2번 비교한다.
int32 CountClosePairs(const TArray<AActor*>& Enemies, double Radius)
{
    // 이 이름으로 Unreal Insights에서 걸린 시간을 볼 수 있다.
    TRACE_CPUPROFILER_EVENT_SCOPE(CountClosePairs);

    // 위치를 먼저 모아 두면 안쪽 반복문에서 함수를 부르지 않는다.
    TArray<FVector> Locations;
    Locations.Reserve(Enemies.Num());
    for (const AActor* Enemy : Enemies)
        Locations.Add(Enemy->GetActorLocation());

    int32 Pairs = 0;
    for (int32 I = 0; I < Locations.Num(); ++I)
        for (int32 J = I + 1; J < Locations.Num(); ++J)
            if (FVector::DistSquared(Locations[I], Locations[J]) < Radius * Radius)
                ++Pairs;
    return Pairs;
}
