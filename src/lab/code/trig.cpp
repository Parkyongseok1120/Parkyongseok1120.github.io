#include <cmath>

constexpr float Pi = 3.14159265f;

// std::sin과 std::cos은 라디안을 받으므로 도를 먼저 바꾼다.
float ToRadians(float Degrees) { return Degrees * Pi / 180; }
float ToDegrees(float Radians) { return Radians * 180 / Pi; }

// 중심이 원점이고 반지름이 Radius인 원 위의 점
void PointOnCircle(float Radius, float Degrees, float& X, float& Y)
{
    const float R = ToRadians(Degrees);
    X = Radius * std::cos(R);
    Y = Radius * std::sin(R);
}

// 방향 (X, Y)의 각도. 네 방향을 구분해 -180°부터 180°까지 나온다.
float AngleOf(float X, float Y) { return ToDegrees(std::atan2(Y, X)); }

// From에서 To까지 가까운 쪽으로 도는 각도. 350°에서 10°까지는 20°다.
float DeltaDegrees(float From, float To)
{
    return std::remainder(To - From, 360.f);
}

// 위아래로 흔들리는 높이. Frequency는 1초에 흔들리는 횟수다.
float Wave(float Time, float Amplitude, float Frequency, float Phase)
{
    return Amplitude * std::sin(2 * Pi * Frequency * Time + Phase);
}

// 거리 Distance에서 카메라에 보이는 폭
float VisibleWidth(float Distance, float FovDegrees)
{
    return 2 * Distance * std::tan(ToRadians(FovDegrees) / 2);
}
