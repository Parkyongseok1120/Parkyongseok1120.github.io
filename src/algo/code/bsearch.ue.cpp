#include "Algo/BinarySearch.h"
#include "Algo/IsSorted.h"

// Exp보다 큰 첫 칸의 번호가 곧 레벨이다.
int32 FindLevel(const TArray<int32>& Need, int32 Exp)
{
    checkSlow(Algo::IsSorted(Need));   // 정렬되어 있지 않으면 답이 틀린다
    return Algo::UpperBound(Need, Exp);
}

struct FNotify
{
    float Time = 0;
    FName Name;
};

// 시간순으로 놓인 알림에서 Time 이후의 첫 번째를 찾는다.
const FNotify* FirstAfter(const TArray<FNotify>& Notifies, float Time)
{
    const int32 Index = Algo::LowerBoundBy(Notifies, Time, &FNotify::Time);
    return Notifies.IsValidIndex(Index) ? &Notifies[Index] : nullptr;
}
