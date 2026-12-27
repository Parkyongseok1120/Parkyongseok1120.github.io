#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/Pawn.h"

// 프레임마다 가까운 폰을 모은다. 자리를 버리지 않고 다시 쓴다.
class FNearbyPawns
{
public:
    void Gather(const UWorld* World, const FVector& From, double Range)
    {
        Pawns.Reset();      // 개수만 0으로 만들고 잡아 둔 자리는 남긴다
        for (TActorIterator<APawn> It(World); It; ++It)
            if (FVector::DistSquared(It->GetActorLocation(), From) <= Range * Range)
                Pawns.Add(*It);
    }

private:
    TArray<APawn*> Pawns;
};

// 개수를 알면 미리 잡는다.
TArray<FVector> CirclePoints(int32 Count, double Radius)
{
    TArray<FVector> Points;
    Points.Reserve(Count);
    for (int32 I = 0; I < Count; ++I)
    {
        const double Angle = UE_DOUBLE_TWO_PI * I / Count;
        Points.Emplace(FMath::Cos(Angle) * Radius, FMath::Sin(Angle) * Radius, 0.0);
    }
    return Points;
}
