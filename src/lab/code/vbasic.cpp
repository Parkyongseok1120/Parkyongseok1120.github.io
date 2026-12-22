#include <cmath>

struct Vec2
{
    float X = 0, Y = 0;
    Vec2 operator+(Vec2 B) const { return {X + B.X, Y + B.Y}; }
    Vec2 operator-(Vec2 B) const { return {X - B.X, Y - B.Y}; }
    Vec2 operator*(float S) const { return {X * S, Y * S}; }
};

struct Vec3
{
    float X = 0, Y = 0, Z = 0;
    Vec3 operator+(Vec3 B) const { return {X + B.X, Y + B.Y, Z + B.Z}; }
    Vec3 operator-(Vec3 B) const { return {X - B.X, Y - B.Y, Z - B.Z}; }
    Vec3 operator*(float S) const { return {X * S, Y * S, Z * S}; }
};

// 피타고라스 정리로 구한 크기
float Length(Vec2 V) { return std::sqrt(V.X * V.X + V.Y * V.Y); }
float Length(Vec3 V)
{
    return std::sqrt(V.X * V.X + V.Y * V.Y + V.Z * V.Z);
}

// 길이를 1로 맞춘다. 크기가 0이면 나눌 수 없으므로 영벡터를 돌려준다.
Vec3 Normalize(Vec3 V)
{
    const float L = Length(V);
    return L > 1e-6f ? V * (1 / L) : Vec3{};
}

// 목표를 향해 이번 프레임에 갈 자리. 목표를 지나치지 않는다.
Vec3 MoveToward(Vec3 From, Vec3 To, float Speed, float DeltaTime)
{
    const Vec3 Offset = To - From;
    const float Step = Speed * DeltaTime;
    if (Length(Offset) <= Step) return To;
    return From + Normalize(Offset) * Step;
}
