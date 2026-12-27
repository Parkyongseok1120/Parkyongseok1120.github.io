#include <cmath>

struct Vec2 { float X, Y; };
struct Box { Vec2 Min, Max; };      // 왼쪽 아래와 오른쪽 위

//<
// 한 방향이라도 떨어져 있으면 겹치지 않는다
bool Overlaps(const Box& A, const Box& B)
{
    if (A.Max.X <= B.Min.X) return false;   //@left
    if (B.Max.X <= A.Min.X) return false;   //@right
    if (A.Max.Y <= B.Min.Y) return false;   //@below
    if (B.Max.Y <= A.Min.Y) return false;   //@above
    return true;                            //@hit
}

// 겹친 A를 가장 짧게 밀어내는 이동
Vec2 PushOut(const Box& A, const Box& B)
{
    const float Left = B.Min.X - A.Max.X;
    const float Right = B.Max.X - A.Min.X;
    const float Down = B.Min.Y - A.Max.Y;
    const float Up = B.Max.Y - A.Min.Y;
    const float X = -Left < Right ? Left : Right;   //@x
    const float Y = -Down < Up ? Down : Up;         //@y
    if (std::abs(X) < std::abs(Y)) return {X, 0};   //@pushx
    return {0, Y};                                  //@pushy
}
//>
