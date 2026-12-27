#include <cstdlib>
#include <vector>

struct Map
{
    int Width = 0;
    std::vector<bool> Wall;
    bool IsWall(int X, int Y) const { return Wall[Y * Width + X]; }
};

//<
// 두 칸을 잇는 직선을 따라가며 벽이 있는지 본다. 정수만 쓴다
bool CanSee(const Map& World, int X, int Y,
            int GoalX, int GoalY)
{
    const int DX = std::abs(GoalX - X);
    const int DY = std::abs(GoalY - Y);
    const int StepX = X < GoalX ? 1 : -1;
    const int StepY = Y < GoalY ? 1 : -1;
    int Error = DX - DY;                                //@init

    while (X != GoalX || Y != GoalY)
    {
        const int Twice = Error * 2;
        if (Twice > -DY) { Error -= DY; X += StepX; }   //@x //@both
        if (Twice < DX)  { Error += DX; Y += StepY; }   //@y //@both
        if (World.IsWall(X, Y)) return false;           //@wall
    }
    return true;                                        //@see
}
//>
