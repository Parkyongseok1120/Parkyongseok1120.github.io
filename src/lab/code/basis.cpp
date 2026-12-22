#include <cmath>

// U를 A번, V를 B번 더한 선형결합
Vec2 Combine(Vec2 U, Vec2 V, float A, float B) { return U * A + V * B; }

// 기저 U, V로 읽은 P의 좌표. 두 벡터가 평행하면 false를 돌려준다.
bool ToCoordinates(Vec2 P, Vec2 U, Vec2 V, Vec2& Out)
{
    const float Det = Cross2D(U, V);
    if (std::abs(Det) <= 1e-6f * Length(U) * Length(V)) return false;
    Out = {Cross2D(P, V) / Det, Cross2D(U, P) / Det};
    return true;
}

// 앞, 오른쪽, 위. 서로 수직이고 길이가 1인 정규직교 기저다.
struct Axes
{
    Vec3 F{1, 0, 0}, R{0, 1, 0}, U{0, 0, 1};
};

// 정규직교 기저에서는 내적만으로 좌표가 나온다.
Vec3 ToLocal(const Axes& A, Vec3 V)
{
    return {Dot(V, A.F), Dot(V, A.R), Dot(V, A.U)};
}
Vec3 ToWorld(const Axes& A, Vec3 V)
{
    return A.F * V.X + A.R * V.Y + A.U * V.Z;
}

// 경사면에 맞춘 기저. 앞 방향에서 법선과 나란한 부분을 뺀다.
Axes AxesOnSlope(Vec3 Normal, Vec3 Forward)
{
    Axes Out;
    Out.U = Normalize(Normal);
    Out.F = Normalize(Forward - Out.U * Dot(Forward, Out.U));
    Out.R = Cross(Out.U, Out.F);
    return Out;
}
