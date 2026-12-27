#include <queue>
#include <vector>

//<
// Opens[A]는 A를 배우면 조건이 하나 풀리는 스킬들
using Lists = std::vector<std::vector<int>>;
std::vector<int> LearnOrder(const Lists& Opens)
{
    const int Count = static_cast<int>(Opens.size());
    std::vector<int> Need(Count);
    for (const auto& List : Opens)
        for (int To : List) ++Need[To];         //@count

    std::queue<int> Ready;
    for (int I = 0; I < Count; ++I)
        if (Need[I] == 0) Ready.push(I);        //@ready

    std::vector<int> Order;
    while (!Ready.empty())
    {
        const int Now = Ready.front();          //@learn
        Ready.pop();                            //@learn
        Order.push_back(Now);                   //@learn
        for (int To : Opens[Now])
            if (--Need[To] == 0) Ready.push(To);    //@open
    }
    // Count보다 짧으면 서로를 기다리는 조건이 있다
    return Order;                               //@done
}
//>
