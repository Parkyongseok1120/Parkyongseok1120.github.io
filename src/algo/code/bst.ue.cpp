#include "Containers/SortedMap.h"

// 키의 순서를 지키는 맵. 안은 트리가 아니라 정렬된 배열이고, 찾을 때 반씩 버린다.
// 넣고 지우는 일이 드물고 자주 읽을 때 알맞다.
struct FLevelTable
{
    TSortedMap<int32, FName> Unlocks;   // 레벨, 열리는 기능

    void Add(int32 Level, FName Feature) { Unlocks.Add(Level, Feature); }

    // 낮은 레벨부터 차례로 나온다
    TArray<FName> UpTo(int32 Level) const
    {
        TArray<FName> Out;
        for (const TPair<int32, FName>& Pair : Unlocks)
        {
            if (Pair.Key > Level) break;
            Out.Add(Pair.Value);
        }
        return Out;
    }
};
