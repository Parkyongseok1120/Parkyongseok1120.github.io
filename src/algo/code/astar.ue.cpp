#include "GameFramework/Pawn.h"
#include "NavigationPath.h"
#include "NavigationSystem.h"

// 내비게이션 메시에서 길을 찾는다. 안에서는 A*가 다각형을 칸처럼 다룬다.
double PathLength(APawn* Pawn, const FVector& Goal)
{
    UNavigationPath* Path = UNavigationSystemV1::FindPathToLocationSynchronously(
        Pawn->GetWorld(), Pawn->GetActorLocation(), Goal, Pawn);

    // 목적지까지 닿지 못하면 가장 가까운 곳까지의 길이 나온다.
    if (!Path || !Path->IsValid() || Path->IsPartial())
        return TNumericLimits<double>::Max();
    return Path->GetPathLength();
}

// 걸어서 가장 빨리 닿는 곳을 고른다. 직선 거리가 가까워도 돌아가야 할 수 있다.
int32 NearestByPath(APawn* Pawn, const TArray<FVector>& Spots)
{
    int32 Best = INDEX_NONE;
    double BestLength = TNumericLimits<double>::Max();
    for (int32 I = 0; I < Spots.Num(); ++I)
    {
        const double Length = PathLength(Pawn, Spots[I]);
        if (Length < BestLength)
        {
            BestLength = Length;
            Best = I;
        }
    }
    return Best;
}
