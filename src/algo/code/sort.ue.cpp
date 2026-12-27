#include "Algo/BinarySearch.h"
#include "Algo/IsSorted.h"
#include "Algo/StableSort.h"

struct FRankRow
{
    FString Name;
    int32 Score = 0;
};

// 점수가 높은 순서. 점수가 같으면 원래의 앞뒤를 지킨다.
void SortRank(TArray<FRankRow>& Rows)
{
    Algo::StableSortBy(Rows, &FRankRow::Score, TGreater<>());
}

// 이미 정렬된 순위표에 하나만 끼워 넣는다. 다시 정렬하지 않는다.
int32 InsertRank(TArray<FRankRow>& Rows, FRankRow Row)
{
    checkSlow(Algo::IsSortedBy(Rows, &FRankRow::Score, TGreater<>()));
    const int32 Index = Algo::UpperBoundBy(Rows, Row.Score, &FRankRow::Score, TGreater<>());
    Rows.Insert(MoveTemp(Row), Index);
    return Index;
}
