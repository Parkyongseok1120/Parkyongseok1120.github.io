#include <cmath>

// 언리얼과 같은 순서와 부호를 쓴다. 단위는 도(°)다.
struct Euler
{
    float Pitch = 0, Yaw = 0, Roll = 0;
};

// roll, pitch, yaw의 순서로 돌린 뒤의 앞, 오른쪽, 위
Axes AxesOf(Euler E)
{
    const float P = ToRadians(E.Pitch), Y = ToRadians(E.Yaw);
    const float R = ToRadians(E.Roll);
    const float CP = std::cos(P), SP = std::sin(P);
    const float CY = std::cos(Y), SY = std::sin(Y);
    const float CR = std::cos(R), SR = std::sin(R);

    Axes Out;
    Out.F = {CP * CY, CP * SY, SP};
    Out.R = {SR * SP * CY - CR * SY, SR * SP * SY + CR * CY, -SR * CP};
    Out.U = {-CR * SP * CY - SR * SY, SR * CY - CR * SP * SY, CR * CP};
    return Out;
}

// Dir을 바라보는 각도. 바로 위나 아래를 볼 때는 yaw가 0이 된다.
Euler LookRotation(Vec3 Dir)
{
    const float Flat = std::sqrt(Dir.X * Dir.X + Dir.Y * Dir.Y);
    return {ToDegrees(std::atan2(Dir.Z, Flat)),
            ToDegrees(std::atan2(Dir.Y, Dir.X)), 0};
}

// 로드리게스 공식. 축 N(길이 1)을 중심으로 V를 돌린다.
Vec3 RotateAroundAxis(Vec3 V, Vec3 N, float Degrees)
{
    const float C = std::cos(ToRadians(Degrees));
    const float S = std::sin(ToRadians(Degrees));
    return V * C + Cross(N, V) * S + N * (Dot(N, V) * (1 - C));
}
