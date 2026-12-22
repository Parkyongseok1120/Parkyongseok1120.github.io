#include <cmath>

// 원근 투영. 가까운 면이 1, 무한히 먼 곳이 0인 뒤집은 깊이를 쓴다.
Mat4 Perspective(float VerticalFov, float Aspect, float Near)
{
    const float T = std::tan(ToRadians(VerticalFov) / 2);
    return {{{1 / (Aspect * T), 0, 0, 0},
             {0, 1 / T, 0, 0},
             {0, 0, 0, Near},
             {0, 0, 1, 0}}}; // 거리를 w로 보낸다
}

// 월드의 점을 화면의 픽셀로. ViewProj는 투영 * 뷰다.
bool ToScreen(const Mat4& ViewProj, Vec3 P, Vec2 Size, Vec2& Out)
{
    const Mat<4, 1> Clip = ViewProj * Mat<4, 1>{{{P.X}, {P.Y}, {P.Z}, {1}}};
    const float W = Clip.M[3][0];
    if (W <= 0) return false; // 카메라 뒤에 있다
    Out.X = (Clip.M[0][0] / W + 1) / 2 * Size.X;
    Out.Y = (1 - Clip.M[1][0] / W) / 2 * Size.Y; // 화면은 아래가 +y다
    return true;
}

// 안쪽을 향한 법선 N과 위치 D
struct Plane
{
    Vec3 N;
    float D = 0;
};

// 행렬의 행을 더하고 빼면 왼쪽, 오른쪽, 아래, 위, 가까운 면이 나온다.
void FrustumPlanes(const Mat4& ViewProj, Plane (&Out)[5])
{
    const auto& M = ViewProj.M;
    const int Row[5] = {0, 0, 1, 1, 2};
    const float Sign[5] = {1, -1, 1, -1, -1};
    for (int I = 0; I < 5; ++I)
    {
        const float* R = M[Row[I]];
        const auto At = [&](int C) { return M[3][C] + Sign[I] * R[C]; };
        const Vec3 N{At(0), At(1), At(2)};
        const float K = 1 / Length(N);
        Out[I] = {N * K, At(3) * K};
    }
}

// 한 면에서라도 반지름보다 더 바깥이면 그리지 않는다.
bool IsVisible(const Plane (&Planes)[5], Vec3 Center, float Radius)
{
    for (const Plane& P : Planes)
        if (Dot(P.N, Center) + P.D < -Radius) return false;
    return true;
}
