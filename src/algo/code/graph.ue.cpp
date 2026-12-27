#include "CoreMinimal.h"

// 지역의 이름으로 이웃을 적는다. 번호를 따로 정하지 않아도 된다.
class FWorldMap
{
public:
    void Connect(FName A, FName B)
    {
        Links.FindOrAdd(A).AddUnique(B);
        Links.FindOrAdd(B).AddUnique(A);
    }

    // 지역을 없앨 때는 이웃의 목록에서도 지운다
    void Remove(FName Area)
    {
        TArray<FName> Next;
        if (!Links.RemoveAndCopyValue(Area, Next)) return;
        for (FName Other : Next)
            if (TArray<FName>* List = Links.Find(Other)) List->Remove(Area);
    }

    TConstArrayView<FName> NextTo(FName Area) const
    {
        const TArray<FName>* List = Links.Find(Area);
        return List ? TConstArrayView<FName>(*List) : TConstArrayView<FName>();
    }

private:
    TMap<FName, TArray<FName>> Links;
};
