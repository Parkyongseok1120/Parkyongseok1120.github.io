#include <cmath>
#include <map>
#include <utility>
#include <vector>

struct Point { float X, Y; };

//<
// 맵을 네모 칸으로 나누고 칸마다 들어 있는 유닛의 번호를 적어 둔다
class SpatialGrid
{
public:
    explicit SpatialGrid(float Size) : CellSize(Size) {}

    void Add(int Id, Point P) { Cells[{Index(P.X), Index(P.Y)}].push_back(Id); }

    std::vector<int> FindNear(Point P, float Radius,
                              const std::vector<Point>& Units) const
    {
        std::vector<int> Found;
        const int Left = Index(P.X - Radius);           //@range
        const int Right = Index(P.X + Radius);          //@range
        const int Low = Index(P.Y - Radius);            //@range
        const int High = Index(P.Y + Radius);           //@range
        for (int Y = Low; Y <= High; ++Y)
            for (int X = Left; X <= Right; ++X)
            {
                const auto Cell = Cells.find({X, Y});
                if (Cell == Cells.end()) continue;                          //@skip
                for (int Id : Cell->second)
                    if (Close(Units[Id], P, Radius))    //@test
                        Found.push_back(Id);            //@test
            }
        return Found;                                                       //@done
    }

private:
    int Index(float V) const { return static_cast<int>(std::floor(V / CellSize)); }
    static bool Close(Point A, Point B, float Radius)
    {
        const float X = A.X - B.X, Y = A.Y - B.Y;
        return X * X + Y * Y <= Radius * Radius;
    }
    float CellSize;
    std::map<std::pair<int, int>, std::vector<int>> Cells;
};
//>
