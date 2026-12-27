#include <algorithm>
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>

struct Grid
{
    int Width = 0;
    std::vector<int> Weight;    // 들어가는 데 드는 비용. 벽은 0

    std::vector<int> Neighbors(int Cell) const
    {
        const int X = Cell % Width, Height = static_cast<int>(Weight.size()) / Width;
        const int Y = Cell / Width;
        std::vector<int> Out;
        if (X + 1 < Width) Out.push_back(Cell + 1);
        if (Y + 1 < Height) Out.push_back(Cell + Width);
        if (X > 0) Out.push_back(Cell - 1);
        if (Y > 0) Out.push_back(Cell - Width);
        std::erase_if(Out, [this](int Next) { return Weight[Next] == 0; });
        return Out;
    }
    int Distance(int A, int B) const
    {
        return std::abs(A % Width - B % Width) + std::abs(A / Width - B / Width);
    }
};
enum class Mode { Bfs, Dijkstra, AStar };

//<
std::vector<int> FindPath(const Grid& Map, int Start, int Goal, Mode Way)
{
    using Item = std::tuple<int, int, int>;     // 점수, 넣은 순서, 칸
    std::priority_queue<Item, std::vector<Item>, std::greater<>> Open;
    std::vector<int> Cost(Map.Weight.size(), INT_MAX), From(Cost.size(), -1);
    std::vector<bool> Done(Cost.size());
    int Order = 0;

    Cost[Start] = 0;
    Open.push({0, 0, Start});                               //@start
    while (!Open.empty() && !Done[Goal])
    {
        const int Now = std::get<2>(Open.top());            //@visit
        Open.pop();
        if (Done[Now]) continue;
        Done[Now] = true;

        for (int Next : Map.Neighbors(Now))
        {
            const int Step = Way == Mode::Bfs ? 1 : Map.Weight[Next];
            if (Cost[Now] + Step >= Cost[Next]) continue;
            Cost[Next] = Cost[Now] + Step;
            From[Next] = Now;                               //@visit
            const int Guess = Way == Mode::AStar ? Map.Distance(Next, Goal) : 0;
            Open.push({Cost[Next] + Guess, ++Order, Next}); //@visit
        }
    }
    if (!Done[Goal]) return {};                             //@fail

    std::vector<int> Path;
    for (int Cell = Goal; Cell != -1; Cell = From[Cell])
        Path.push_back(Cell);                               //@path
    std::reverse(Path.begin(), Path.end());
    return Path;                                            //@done
}
//>
