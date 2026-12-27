#include <utility>
#include <vector>

//<
// 순서를 지키며 지운다. 뒤의 칸을 한 칸씩 당긴다
template <typename T>
void RemoveKeepOrder(std::vector<T>& Items, int Index)    //@keep0
{
    const int Last = static_cast<int>(Items.size()) - 1;
    for (int I = Index; I < Last; ++I)
        Items[I] = std::move(Items[I + 1]);     //@move
    Items.pop_back();                           //@pop
}

// 순서를 버리고 지운다. 마지막 칸으로 덮어쓴다
template <typename T>
void RemoveSwap(std::vector<T>& Items, int Index)     //@swap0
{
    const int Last = static_cast<int>(Items.size()) - 1;
    if (Index != Last)
        Items[Index] = std::move(Items[Last]);  //@swap
    Items.pop_back();                           //@cut
}
//>
