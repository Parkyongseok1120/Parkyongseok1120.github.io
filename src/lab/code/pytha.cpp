#include <algorithm>
#include <cmath>

// 직각을 사이에 둔 두 변으로 빗변을 구한다. std::hypot(A, B)와 같다.
float Hypotenuse(float A, float B)
{
    return std::sqrt(A * A + B * B);
}

// 빗변과 한 변으로 나머지 변을 구한다.
// 빗변이 더 짧으면 삼각형이 될 수 없으므로 0을 돌려준다.
float OtherLeg(float C, float A)
{
    return std::sqrt(std::max(C * C - A * A, 0.0f));
}

// C의 맞은편 각도가 90°인지 확인한다.
// 소수는 오차가 있어서 ==로 비교하지 않는다. 허용 오차는 크기에 맞춘다.
bool IsRightAngle(float A, float B, float C)
{
    const float Sum = A * A + B * B;
    return std::abs(Sum - C * C) <= 1e-4f * Sum;
}
