#include <cmath>

float Dot(Vec3 A, Vec3 B) { return A.X * B.X + A.Y * B.Y + A.Z * B.Z; }

// A와 B에 모두 수직인 벡터. 순서를 바꾸면 방향이 반대가 된다.
Vec3 Cross(Vec3 A, Vec3 B)
{
    return {A.Y * B.Z - A.Z * B.Y,
            A.Z * B.X - A.X * B.Z,
            A.X * B.Y - A.Y * B.X};
}

// 평면에서 쓰는 외적. 양수면 B가 A의 반시계 방향에 있다.
float Cross2D(Vec2 A, Vec2 B) { return A.X * B.Y - A.Y * B.X; }

// 목표가 시야각 안에 있는지. Forward의 길이는 1이어야 한다.
bool IsInView(Vec3 Eye, Vec3 Forward, Vec3 Target, float FovDegrees)
{
    const Vec3 ToTarget = Normalize(Target - Eye);
    const float CosHalf = std::cos(ToRadians(FovDegrees / 2));
    return Dot(Forward, ToTarget) >= CosHalf;
}

// 벽에 부딪혔을 때 벽을 파고드는 부분만 빼고 미끄러진다.
Vec3 SlideAlong(Vec3 Velocity, Vec3 WallNormal)
{
    return Velocity - WallNormal * Dot(Velocity, WallNormal);
}

// 삼각형의 법선과 넓이
Vec3 TriangleNormal(Vec3 A, Vec3 B, Vec3 C)
{
    return Normalize(Cross(B - A, C - A));
}
float TriangleArea(Vec3 A, Vec3 B, Vec3 C)
{
    return Length(Cross(B - A, C - A)) / 2;
}
