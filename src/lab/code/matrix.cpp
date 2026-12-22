// R행 C열 행렬. M[행][열]로 읽는다.
template <int R, int C>
struct Mat
{
    float M[R][C] = {};
};

// 앞의 열 개수와 뒤의 행 개수가 다르면 컴파일되지 않는다.
template <int R, int N, int C>
Mat<R, C> operator*(const Mat<R, N>& A, const Mat<N, C>& B)
{
    Mat<R, C> Out;
    for (int Row = 0; Row < R; ++Row)
        for (int Col = 0; Col < C; ++Col)
            for (int I = 0; I < N; ++I) // A의 행과 B의 열을 내적한다
                Out.M[Row][Col] += A.M[Row][I] * B.M[I][Col];
    return Out;
}

template <int R, int C>
Mat<R, C> operator*(Mat<R, C> A, float K)
{
    for (auto& Row : A.M)
        for (float& Value : Row) Value *= K;
    return A;
}

// 대각선만 1인 단위행렬
template <int N>
Mat<N, N> Identity()
{
    Mat<N, N> Out;
    for (int I = 0; I < N; ++I) Out.M[I][I] = 1;
    return Out;
}

// 행과 열을 바꾼 전치행렬
template <int R, int C>
Mat<C, R> Transpose(const Mat<R, C>& A)
{
    Mat<C, R> Out;
    for (int Row = 0; Row < R; ++Row)
        for (int Col = 0; Col < C; ++Col) Out.M[Col][Row] = A.M[Row][Col];
    return Out;
}
