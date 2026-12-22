#include <cmath>

using Mat3 = Mat<3, 3>;

// 열을 읽으면 x축과 y축이 옮겨 간 자리, 마지막 열이 이동량이다.
Mat3 Scale2D(Vec2 S)
{
    return {{{S.X, 0, 0}, {0, S.Y, 0}, {0, 0, 1}}};
}
Mat3 Rotate2D(float Degrees)
{
    const float C = std::cos(ToRadians(Degrees));
    const float S = std::sin(ToRadians(Degrees));
    return {{{C, -S, 0}, {S, C, 0}, {0, 0, 1}}};
}
Mat3 Translate2D(Vec2 T)
{
    return {{{1, 0, T.X}, {0, 1, T.Y}, {0, 0, 1}}};
}

// 오른쪽 행렬부터 적용되므로 크기, 회전, 이동의 순서가 된다.
Mat3 MakeTransform(Vec2 T, float Degrees, Vec2 S)
{
    return Translate2D(T) * Rotate2D(Degrees) * Scale2D(S);
}

// 방향은 W가 0이라 마지막 열의 이동량이 사라진다.
Vec2 Transform(const Mat3& A, Vec2 V, float W)
{
    return {A.M[0][0] * V.X + A.M[0][1] * V.Y + A.M[0][2] * W,
            A.M[1][0] * V.X + A.M[1][1] * V.Y + A.M[1][2] * W};
}
Vec2 TransformPoint(const Mat3& A, Vec2 P) { return Transform(A, P, 1); }
Vec2 TransformVector(const Mat3& A, Vec2 V) { return Transform(A, V, 0); }

// 넓이의 배율. 음수면 뒤집힌 변환이다.
float AreaScale(const Mat3& A)
{
    return A.M[0][0] * A.M[1][1] - A.M[0][1] * A.M[1][0];
}
