#include <algorithm>
#include <cmath>

struct Body
{
    Vec3 Position, Velocity;
};

// 오일러 방법. 바뀌기 전의 속도로 위치를 옮긴다.
void StepEuler(Body& B, Vec3 Acceleration, float Dt)
{
    B.Position = B.Position + B.Velocity * Dt;
    B.Velocity = B.Velocity + Acceleration * Dt;
}

// 반암시적 오일러. 속도를 먼저 바꾸고 그 속도로 위치를 옮긴다.
void StepSemiImplicit(Body& B, Vec3 Acceleration, float Dt)
{
    B.Velocity = B.Velocity + Acceleration * Dt;
    B.Position = B.Position + B.Velocity * Dt;
}

// 질량 1인 물체의 스프링 가속도. K는 세기, C는 흔들림을 줄이는 정도다.
Vec3 SpringAcceleration(const Body& B, Vec3 Rest, float K, float C)
{
    return (B.Position - Rest) * -K - B.Velocity * C;
}

// 프레임이 길어도 물리는 항상 같은 간격으로 나눠 계산한다.
struct FixedClock
{
    float Step = 1.f / 60;
    float Left = 0;

    template <typename Fn>
    void Advance(float DeltaTime, Fn Simulate)
    {
        Left += std::min(DeltaTime, 0.25f); // 멈췄다 돌아온 프레임 대비
        for (; Left >= Step; Left -= Step) Simulate(Step);
    }
};

// Time초 뒤에 목표에 닿는 처음 속도. Gravity는 양수로 넣는다.
Vec3 LaunchVelocity(Vec3 From, Vec3 To, float Time, float Gravity)
{
    Vec3 V = (To - From) * (1 / Time);
    V.Z += Gravity * Time / 2;
    return V;
}
