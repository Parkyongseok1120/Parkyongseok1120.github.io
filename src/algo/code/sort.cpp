#include <utility>
#include <vector>

//<
// 앞에서부터 하나씩 들어서 제자리에 끼워 넣는다
void InsertionSort(std::vector<int>& A)         //@init
{
    const int Count = static_cast<int>(A.size());
    for (int I = 1; I < Count; ++I)
    {
        const int Value = A[I];                 //@take
        int J = I;
        while (J > 0 && A[J - 1] > Value)       //@stop
        {
            A[J] = A[J - 1];                    //@shift
            --J;
        }
        A[J] = Value;                           //@put
    }
}                                               //@done

// 남은 것 가운데 가장 작은 것을 골라 앞에 놓는다
void SelectionSort(std::vector<int>& A)         //@sinit
{
    const int Count = static_cast<int>(A.size());
    for (int I = 0; I < Count - 1; ++I)
    {
        int Small = I;
        for (int J = I + 1; J < Count; ++J)
            if (A[J] < A[Small]) Small = J;     //@see
        std::swap(A[I], A[Small]);              //@swap
    }
}
//>
