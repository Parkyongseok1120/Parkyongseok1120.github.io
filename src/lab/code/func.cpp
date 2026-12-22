#include <algorithm>
#include <cmath>

// 일차함수. a는 기울기, b는 x가 0일 때의 y다.
float Linear(float X, float A, float B) { return A * X + B; }

// 이차함수. 꼭짓점은 (H, K)에 있다.
float Quadratic(float X, float A, float H, float K)
{
    const float D = X - H;
    return A * D * D + K;
}

// 진행률 T(0~1)에 맞춰 A와 B 사이의 값을 구한다.
float Lerp(float A, float B, float T) { return A + (B - A) * T; }

// 이징 함수. 입력과 출력이 모두 0에서 1 사이다.
float EaseIn(float T) { return T * T; }
float EaseOut(float T) { return 1 - (1 - T) * (1 - T); }
float SmoothStep(float T)
{
    T = std::clamp(T, 0.f, 1.f);
    return T * T * (3 - 2 * T);
}

// 1.6초 동안 0cm에서 300cm까지 열리는 문의 높이
float DoorHeight(float Seconds)
{
    const float T = std::clamp(Seconds / 1.6f, 0.f, 1.f);
    return Lerp(0, 300, SmoothStep(T));
}
