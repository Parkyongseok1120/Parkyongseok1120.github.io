#include <deque>
#include <vector>

//<
// 이어진 곳을 모두 돌고 본 순서를 돌려준다
using Lists = std::vector<std::vector<int>>;
std::vector<int> Walk(const Lists& Links, int Start, bool Deep)
{
    std::vector<int> Order;
    std::vector<bool> Seen(Links.size());
    std::deque<int> Wait{Start};                    //@init
    while (!Wait.empty())
    {
        // 뒤에서 꺼내면 깊이 우선, 앞에서 꺼내면 너비 우선
        const int Now = Deep ? Wait.back()                  //@take
                             : Wait.front();                //@take
        Deep ? Wait.pop_back() : Wait.pop_front();          //@take
        if (Seen[Now]) continue;                    //@skip
        Seen[Now] = true;
        Order.push_back(Now);
        for (int To : Links[Now])
            if (!Seen[To]) Wait.push_back(To);      //@add
    }
    return Order;                                   //@done
}
//>
