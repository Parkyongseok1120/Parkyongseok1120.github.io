#include "CoreMinimal.h"

// 가방 안에 가방이 들어갈 수 있는 아이템
struct FBagItem
{
    FName Name;
    double Weight = 0;
    TArray<FBagItem> Inside;
};

// 안에 든 것의 무게를 모두 더한다. 너무 깊으면 자료가 잘못된 것으로 본다.
double TotalWeight(const FBagItem& Item, int32 Depth = 0)
{
    if (!ensure(Depth < 32)) return 0;

    double Total = Item.Weight;
    for (const FBagItem& Child : Item.Inside)
        Total += TotalWeight(Child, Depth + 1);
    return Total;
}
