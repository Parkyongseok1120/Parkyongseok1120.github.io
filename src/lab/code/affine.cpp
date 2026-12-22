#include <cmath>

// 비중의 합이 1인 아핀 결합. 위치끼리 섞어도 위치가 나온다.
Vec3 Blend(Vec3 W, Vec3 A, Vec3 B, Vec3 C)
{
    return A * W.X + B * W.Y + C * W.Z;
}
Vec2 BlendUV(Vec3 W, Vec2 A, Vec2 B, Vec2 C)
{
    return A * W.X + B * W.Y + C * W.Z;
}

// 무게중심 좌표. 맞은편 작은 삼각형의 넓이를 전체 넓이로 나눈다.
bool Barycentric(Vec3 P, Vec3 A, Vec3 B, Vec3 C, Vec3& W)
{
    const Vec3 N = Cross(B - A, C - A);
    const float NN = Dot(N, N);
    if (NN < 1e-12f) return false; // 세 점이 한 줄에 있다
    W.X = Dot(N, Cross(C - B, P - B)) / NN;
    W.Y = Dot(N, Cross(A - C, P - C)) / NN;
    W.Z = 1 - W.X - W.Y;
    return true;
}
bool IsInside(Vec3 W) { return W.X >= 0 && W.Y >= 0 && W.Z >= 0; }

// 광선과 삼각형의 충돌. 맞으면 거리와 무게중심 좌표가 나온다.
bool RayTriangle(Vec3 Origin, Vec3 Dir, Vec3 A, Vec3 B, Vec3 C,
                 float& Distance, Vec3& W)
{
    const Vec3 E1 = B - A, E2 = C - A, S = Origin - A;
    const Vec3 P = Cross(Dir, E2), Q = Cross(S, E1);
    const float Det = Dot(E1, P);
    if (std::abs(Det) < 1e-8f) return false; // 광선이 면과 평행하다
    W.Y = Dot(S, P) / Det;
    W.Z = Dot(Dir, Q) / Det;
    W.X = 1 - W.Y - W.Z;
    Distance = Dot(E2, Q) / Det;
    return IsInside(W) && Distance >= 0;
}
