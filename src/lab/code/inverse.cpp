#include <cmath>
#include <utility>

using Mat2 = Mat<2, 2>;

float Determinant(const Mat2& A)
{
    return A.M[0][0] * A.M[1][1] - A.M[0][1] * A.M[1][0];
}

// 행렬식이 0에 가까우면 되돌릴 수 없으므로 false를 돌려준다.
bool Inverse(const Mat2& A, Mat2& Out)
{
    const float Det = Determinant(A);
    if (std::abs(Det) < 1e-6f) return false;
    const Mat2 Swapped = {{{A.M[1][1], -A.M[0][1]},
                           {-A.M[1][0], A.M[0][0]}}};
    Out = Swapped * (1 / Det);
    return true;
}

// 크기, 회전, 이동으로 만든 변환을 반대 순서로 되돌린다.
Mat3 InverseTransform(Vec2 T, float Degrees, Vec2 S)
{
    return Scale2D({1 / S.X, 1 / S.Y}) * Rotate2D(-Degrees)
         * Translate2D(T * -1);
}

// 가우스 소거법. 식끼리 빼서 미지수를 하나씩 없앤다.
template <int N>
bool Solve(Mat<N, N> A, Mat<N, 1> B, Mat<N, 1>& X)
{
    for (int I = 0; I < N; ++I)
    {
        int Best = I; // 가장 큰 값을 가진 행으로 나눠야 오차가 작다
        for (int R = I + 1; R < N; ++R)
            if (std::abs(A.M[R][I]) > std::abs(A.M[Best][I])) Best = R;
        if (std::abs(A.M[Best][I]) < 1e-6f) return false;
        std::swap(A.M[I], A.M[Best]);
        std::swap(B.M[I], B.M[Best]);
        for (int R = 0; R < N; ++R)
        {
            if (R == I) continue;
            const float K = A.M[R][I] / A.M[I][I];
            for (int C = I; C < N; ++C) A.M[R][C] -= K * A.M[I][C];
            B.M[R][0] -= K * B.M[I][0];
        }
    }
    for (int I = 0; I < N; ++I) X.M[I][0] = B.M[I][0] / A.M[I][I];
    return true;
}
