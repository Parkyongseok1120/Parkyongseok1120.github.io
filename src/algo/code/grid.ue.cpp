#include "GameFramework/Actor.h"

// 칸의 번호를 키로 쓰면 빈 칸은 메모리를 쓰지 않는다. 번호는 음수여도 된다.
class FActorGrid
{
public:
    explicit FActorGrid(double InCellSize) : CellSize(InCellSize) {}

    // 많이 움직이는 게임에서는 매 프레임 비우고 다시 넣는 방법이 간단하다.
    void Rebuild(const TArray<AActor*>& Actors)
    {
        Cells.Reset();
        for (AActor* Actor : Actors)
            Cells.FindOrAdd(ToCell(Actor->GetActorLocation())).Add(Actor);
    }

    void FindNear(const FVector& Center, double Radius, TArray<AActor*>& Out) const
    {
        const FIntPoint Min = ToCell(Center - FVector(Radius));
        const FIntPoint Max = ToCell(Center + FVector(Radius));
        for (int32 Y = Min.Y; Y <= Max.Y; ++Y)
            for (int32 X = Min.X; X <= Max.X; ++X)
                if (const TArray<AActor*>* Cell = Cells.Find(FIntPoint(X, Y)))
                    for (AActor* Actor : *Cell)
                        if (FVector::DistSquared2D(Actor->GetActorLocation(), Center) <= Radius * Radius)
                            Out.Add(Actor);
    }

private:
    FIntPoint ToCell(const FVector& P) const
    {
        return FIntPoint(FMath::FloorToInt32(P.X / CellSize), FMath::FloorToInt32(P.Y / CellSize));
    }
    double CellSize;
    TMap<FIntPoint, TArray<AActor*>> Cells;
};
