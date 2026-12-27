#include "CoreMinimal.h"

// 한 줄로 저장한 타일 지도. 밖을 읽으려 하면 벽으로 본다.
struct FTileMap
{
    static constexpr uint8 Wall = 255;
    FIntPoint Size = FIntPoint::ZeroValue;
    TArray<uint8> Tiles;

    void Init(FIntPoint InSize)
    {
        Size = InSize;
        Tiles.Init(0, Size.X * Size.Y);
    }

    bool IsInside(FIntPoint P) const
    {
        return P.X >= 0 && P.Y >= 0 && P.X < Size.X && P.Y < Size.Y;
    }

    uint8 Get(FIntPoint P) const
    {
        return IsInside(P) ? Tiles[P.Y * Size.X + P.X] : Wall;
    }
};

// 번호가 맞는지 먼저 확인한다. TArray는 없는 번호를 읽으면 멈춘다.
FName ItemAt(const TArray<FName>& Items, int32 Index)
{
    return Items.IsValidIndex(Index) ? Items[Index] : NAME_None;
}
