#include "Containers/Map.h"
#include "Engine/Texture2D.h"

struct FItemData
{
    FText Name;
    int32 Price = 0;
};

// 키로 쓸 구조체에는 == 와 GetTypeHash가 있어야 한다.
struct FItemKey
{
    int32 Id = 0;
    int32 Grade = 0;

    bool operator==(const FItemKey& Other) const
    {
        return Id == Other.Id && Grade == Other.Grade;
    }
    friend uint32 GetTypeHash(const FItemKey& Key)
    {
        return HashCombineFast(::GetTypeHash(Key.Id), ::GetTypeHash(Key.Grade));
    }
};

// 한 번만 찾는다. Contains로 확인하고 다시 꺼내면 두 번 찾게 된다.
int32 PriceOf(const TMap<FItemKey, FItemData>& Items, const FItemKey& Key)
{
    const FItemData* Found = Items.Find(Key);
    return Found ? Found->Price : 0;
}
