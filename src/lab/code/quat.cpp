#include <cmath>

struct Quat
{
    float X = 0, Y = 0, Z = 0, W = 1;
    Quat operator*(float S) const { return {X * S, Y * S, Z * S, W * S}; }
    Quat operator+(Quat B) const
    {
        return {X + B.X, Y + B.Y, Z + B.Z, W + B.W};
    }
};

// 축(길이 1)과 각도로 만든다. 각도는 절반만 넣는다.
Quat FromAxisAngle(Vec3 N, float Degrees)
{
    const float Half = ToRadians(Degrees) / 2, S = std::sin(Half);
    return {N.X * S, N.Y * S, N.Z * S, std::cos(Half)};
}

// A * B는 B를 먼저 돌리고 A를 나중에 돌린다.
Quat operator*(Quat A, Quat B)
{
    return {A.W * B.X + A.X * B.W + A.Y * B.Z - A.Z * B.Y,
            A.W * B.Y - A.X * B.Z + A.Y * B.W + A.Z * B.X,
            A.W * B.Z + A.X * B.Y - A.Y * B.X + A.Z * B.W,
            A.W * B.W - A.X * B.X - A.Y * B.Y - A.Z * B.Z};
}

// 켤레. 크기가 1이면 반대로 도는 회전이다.
Quat Conjugate(Quat Q) { return {-Q.X, -Q.Y, -Q.Z, Q.W}; }

Vec3 Rotate(Quat Q, Vec3 V)
{
    const Quat Out = Q * Quat{V.X, V.Y, V.Z, 0} * Conjugate(Q);
    return {Out.X, Out.Y, Out.Z};
}

// 일정한 빠르기로 도는 구면 보간
Quat Slerp(Quat A, Quat B, float T)
{
    float D = A.X * B.X + A.Y * B.Y + A.Z * B.Z + A.W * B.W;
    if (D < 0) { B = B * -1; D = -D; } // 짧은 길로 맞춘다
    float KA = 1 - T, KB = T;
    if (D < 0.9995f) // 거의 같으면 0으로 나누게 되므로 그대로 섞는다
    {
        const float Angle = std::acos(D), S = std::sin(Angle);
        KA = std::sin((1 - T) * Angle) / S;
        KB = std::sin(T * Angle) / S;
    }
    const Quat Q = A * KA + B * KB;
    const float LL = Q.X * Q.X + Q.Y * Q.Y + Q.Z * Q.Z + Q.W * Q.W;
    return Q * (1 / std::sqrt(LL));
}
