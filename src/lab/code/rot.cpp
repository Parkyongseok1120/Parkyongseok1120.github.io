#include <vector>

struct PointMass
{
    Vec3 Position;
    float Kg = 1;
};

// 위치에 질량을 곱해 더하고 전체 질량으로 나눈다.
Vec3 CenterOfMass(const std::vector<PointMass>& Points)
{
    Vec3 Sum;
    float Total = 0;
    for (const PointMass& P : Points)
    {
        Sum = Sum + P.Position * P.Kg;
        Total += P.Kg;
    }
    return Total > 0 ? Sum * (1 / Total) : Vec3{};
}

// Pivot을 지나는 축(길이 1)에 대한 관성 모멘트
float Inertia(const std::vector<PointMass>& Points, Vec3 Pivot, Vec3 Axis)
{
    float Sum = 0;
    for (const PointMass& P : Points)
    {
        const Vec3 Arm = Cross(Axis, P.Position - Pivot); // 크기가 거리다
        Sum += P.Kg * Dot(Arm, Arm);
    }
    return Sum;
}

// 평행축 정리. 무게중심에서 D만큼 떨어진 축의 관성 모멘트
float ParallelAxis(float AtCenter, float Kg, float D)
{
    return AtCenter + Kg * D * D;
}

// 속이 찬 상자의 관성 텐서에서 대각선의 세 값
Vec3 BoxInertia(float Kg, Vec3 Size)
{
    const float X = Size.X * Size.X, Y = Size.Y * Size.Y;
    const float Z = Size.Z * Size.Z;
    return Vec3{Y + Z, X + Z, X + Y} * (Kg / 12);
}

// 토크 = 관성 모멘트 × 각가속도
float AngularAcceleration(float Torque, float I) { return Torque / I; }
