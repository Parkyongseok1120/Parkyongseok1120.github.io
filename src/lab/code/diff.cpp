#include <cmath>

// X에서의 기울기. 양쪽으로 H만큼 떨어진 두 점을 이어서 구한다.
template <typename Fn>
double Derivative(Fn F, double X, double H = 1e-5)
{
    return (F(X + H) - F(X - H)) / (2 * H);
}

// 식으로 미분할 수 있으면 오차 없이 바로 계산한다.
float SmoothStepSlope(float T) { return 6 * T * (1 - T); }

// 두 프레임의 위치로 구한 속도
Vec3 VelocityBetween(Vec3 Previous, Vec3 Current, float DeltaTime)
{
    if (DeltaTime <= 0) return {};
    return (Current - Previous) * (1 / DeltaTime);
}

// 높이 함수로 만든 지형의 법선. x와 y로 각각 미분한 기울기를 쓴다.
template <typename Fn>
Vec3 TerrainNormal(Fn Height, float X, float Y, float H = 1)
{
    const float DX = (Height(X + H, Y) - Height(X - H, Y)) / (2 * H);
    const float DY = (Height(X, Y + H) - Height(X, Y - H)) / (2 * H);
    return Normalize({-DX, -DY, 1});
}
