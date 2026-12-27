#include <utility>
#include <vector>

//<
void QuickSort(std::vector<int>& A,         //@start
               int First, int Last, bool UseMiddle)     //@start
{
    if (First >= Last) return;      //@end

    // 기준을 하나 골라 맨 뒤로 보낸다
    const int Middle = First + (Last - First) / 2;
    const int Pick = UseMiddle ? Middle : Last;
    std::swap(A[Pick], A[Last]);            //@pivot
    const int Pivot = A[Last];

    // 기준보다 작은 값을 앞으로 모은다
    int Small = First;
    for (int I = First; I < Last; ++I)
        if (A[I] < Pivot)                   //@compare
            std::swap(A[Small++], A[I]);    //@swap

    // 기준을 작은 값들 바로 뒤에 놓는다
    std::swap(A[Small], A[Last]);           //@place

    QuickSort(A, First, Small - 1, UseMiddle);
    QuickSort(A, Small + 1, Last, UseMiddle);
}
//>
