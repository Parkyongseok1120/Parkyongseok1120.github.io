#include "Math/RandomStream.h"

struct FLoot
{
    FName Item;
    int32 Weight = 0;
};

// 같은 씨앗으로 만든 FRandomStream은 늘 같은 순서로 나와서 다시 확인하기 쉽다.
FName PickLoot(const TArray<FLoot>& Table, FRandomStream& Random)
{
    int32 Total = 0;
    for (const FLoot& Row : Table)
        Total += Row.Weight;
    if (Total <= 0) return NAME_None;

    int32 Roll = Random.RandRange(0, Total - 1);
    for (const FLoot& Row : Table)
    {
        if (Roll < Row.Weight) return Row.Item;
        Roll -= Row.Weight;
    }
    return NAME_None;
}
