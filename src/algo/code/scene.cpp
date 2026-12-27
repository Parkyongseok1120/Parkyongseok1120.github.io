#include <cmath>
#include <vector>

struct Pose { float X = 0, Y = 0, Angle = 0; };     // 각도는 라디안

//<
struct Part
{
    // 부모의 번호. 자기보다 앞에 있다
    int Parent = -1;
    // 부모를 기준으로 한 자리
    Pose Local;
};

std::vector<Pose> ToWorld(const std::vector<Part>& Parts)
{
    std::vector<Pose> World;
    for (const Part& Now : Parts)
    {
        const Pose& L = Now.Local;
        if (Now.Parent < 0)
        {
            World.push_back(L);                         //@root
            continue;
        }
        const Pose Up = World[Now.Parent];              //@parent
        const float C = std::cos(Up.Angle);
        const float S = std::sin(Up.Angle);
        World.push_back({Up.X + L.X * C - L.Y * S,      //@world
                         Up.Y + L.X * S + L.Y * C,      //@world
                         Up.Angle + L.Angle});          //@world
    }
    return World;                                       //@done
}
//>
