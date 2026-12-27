#include <queue>
#include <vector>

struct TileMap
{
    int Width = 0;
    std::vector<bool> Wall;
    // 벽이 아닌 오른쪽, 아래, 왼쪽, 위
    std::vector<int> Neighbors(int C) const
    {
        const int Count = static_cast<int>(Wall.size());
        std::vector<int> Out;
        if (C % Width + 1 < Width && !Wall[C + 1]) Out.push_back(C + 1);
        if (C + Width < Count && !Wall[C + Width]) Out.push_back(C + Width);
        if (C % Width > 0 && !Wall[C - 1]) Out.push_back(C - 1);
        if (C >= Width && !Wall[C - Width]) Out.push_back(C - Width);
        return Out;
    }
};

//<
// 칸마다 몇 걸음인지 적는다. 갈 수 없는 칸은 -1
std::vector<int> FindReach(const TileMap& Map,
                           int Start, int Move)
{
    std::vector<int> Step(Map.Wall.size(), -1);
    std::queue<int> Wait;
    Step[Start] = 0;                            //@init
    Wait.push(Start);                           //@init
    while (!Wait.empty())
    {
        const int Now = Wait.front();
        Wait.pop();
        if (Step[Now] == Move) continue;        //@stop
        for (int To : Map.Neighbors(Now))
            if (Step[To] < 0)
            {
                Step[To] = Step[Now] + 1;       //@take
                Wait.push(To);                  //@take
            }
    }
    return Step;                                //@done
}
//>
