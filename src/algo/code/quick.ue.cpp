#include "Algo/Sort.h"
#include "Algo/StableSort.h"
#include "GameFramework/Actor.h"

struct FScore
{
    FString Name;
    int32 Kills = 0;
    double Time = 0;
};

// 처치 수가 많은 순서. 같으면 먼저 달성한 사람이 앞에 온다.
void SortRanking(TArray<FScore>& Scores)
{
    Scores.Sort([](const FScore& A, const FScore& B)
    {
        return A.Kills != B.Kills ? A.Kills > B.Kills : A.Time < B.Time;
    });
}

// 거리를 먼저 구해 두고 정렬한다. 비교할 때마다 다시 구하지 않는다.
void SortByDistance(TArray<AActor*>& Actors, const FVector& From)
{
    TArray<TPair<double, AActor*>> Pairs;
    Pairs.Reserve(Actors.Num());
    for (AActor* Actor : Actors)
        Pairs.Emplace(FVector::DistSquared(Actor->GetActorLocation(), From), Actor);

    Algo::SortBy(Pairs, [](const auto& Pair) { return Pair.Key; });

    for (int32 I = 0; I < Pairs.Num(); ++I)
        Actors[I] = Pairs[I].Value;
}
