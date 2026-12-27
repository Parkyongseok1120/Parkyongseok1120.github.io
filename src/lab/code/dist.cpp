#include <cmath>

struct Vec2 { float X = 0, Y = 0; };
struct Vec3 { float X = 0, Y = 0, Z = 0; };

float DistSquared(Vec2 A, Vec2 B)
{
    const float DX = B.X - A.X, DY = B.Y - A.Y;
    return DX * DX + DY * DY;
}

// 제곱끼리 비교하면 제곱근을 구하지 않아도 된다.
bool IsInRange(Vec2 A, Vec2 B, float Range)
{
    return DistSquared(A, B) <= Range * Range;
}

// 길이가 1을 넘을 때만 1로 줄인다. 살짝 기울인 입력은 그대로 둔다.
Vec2 ClampInput(Vec2 Input)
{
    const float L2 = Input.X * Input.X + Input.Y * Input.Y;
    if (L2 <= 1) return Input;
    const float Inv = 1 / std::sqrt(L2);
    return {Input.X * Inv, Input.Y * Inv};
}

// 두 원이 겹친 깊이. 0 이하이면 겹치지 않았다.
float Overlap(Vec2 A, float RA, Vec2 B, float RB)
{
    return RA + RB - std::sqrt(DistSquared(A, B));
}

// 바닥 거리를 먼저 구하고 높이로 한 번 더 구한다.
float Dist3D(Vec3 A, Vec3 B)
{
    const float DX = B.X - A.X, DY = B.Y - A.Y, DZ = B.Z - A.Z;
    const float Floor = std::sqrt(DX * DX + DY * DY);
    return std::sqrt(Floor * Floor + DZ * DZ);
}
