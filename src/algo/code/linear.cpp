#include <vector>

//<
// 값이 있는 첫 번째 칸의 번호. 없으면 -1
int FindIndex(const std::vector<int>& A, int Value)
{
    const int Count = static_cast<int>(A.size());
    for (int I = 0; I < Count; ++I)     //@start
        if (A[I] == Value)              //@look
            return I;                   //@hit
    return -1;                          //@none
}

// 가장 가까운 적의 번호. 비어 있지 않을 때만 부른다
int FindNearest(const std::vector<int>& Distance)
{
    const int Count = static_cast<int>(Distance.size());
    int Best = 0;                                   //@first
    for (int I = 1; I < Count; ++I)
        if (Distance[I] < Distance[Best])           //@cmp
            Best = I;                               //@best
    return Best;                                    //@done
}
//>
