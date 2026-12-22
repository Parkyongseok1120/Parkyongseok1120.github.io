#include <cmath>

using Mat4 = Mat<4, 4>;

struct Camera
{
    Vec3 Eye;
    Axes A;
};

// 목표를 바라보는 카메라
Camera LookAt(Vec3 Eye, Vec3 Target)
{
    Camera Out{Eye, {}};
    Out.A.F = Normalize(Target - Eye);
    Vec3 Side = Cross({0, 0, 1}, Out.A.F);
    if (Length(Side) < 1e-3f) Side = {0, 1, 0}; // 바로 위나 아래를 볼 때
    Out.A.R = Normalize(Side);
    Out.A.U = Cross(Out.A.F, Out.A.R);
    return Out;
}

// 월드의 점을 앞, 오른쪽, 위로 얼마나 떨어졌는지로 바꾼다.
Vec3 ToView(const Camera& C, Vec3 P) { return ToLocal(C.A, P - C.Eye); }

// 뷰 행렬. 화면에 그릴 때의 축인 x 오른쪽, y 위, z 앞으로 적는다.
Mat4 ViewMatrix(const Camera& C)
{
    const Vec3 R = C.A.R, U = C.A.U, F = C.A.F;
    return {{{R.X, R.Y, R.Z, -Dot(C.Eye, R)},
             {U.X, U.Y, U.Z, -Dot(C.Eye, U)},
             {F.X, F.Y, F.Z, -Dot(C.Eye, F)},
             {0, 0, 0, 1}}};
}

// 3인칭 카메라. 기준점에서 앞 방향의 반대쪽으로 물러난다.
Camera OrbitCamera(Vec3 Pivot, Euler Rotation, float Distance)
{
    const Axes A = AxesOf(Rotation);
    return {Pivot - A.F * Distance, A};
}
