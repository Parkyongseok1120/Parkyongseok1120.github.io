#include <cmath>
#include <vector>

//<
// 자료가 N개일 때 한 번씩만 본다
int CountAlive(const std::vector<int>& Health)     //@one0
{
    int Alive = 0;
    for (int Value : Health)
        if (Value > 0) ++Alive;             //@one
    return Alive;                           //@oneend
}

// 둘씩 짝지어 모두 본다
int CountClosePairs(const std::vector<float>& X, float Radius)   //@pair0
{
    const int N = static_cast<int>(X.size());
    int Pairs = 0;
    for (int I = 0; I < N; ++I)
        for (int J = I + 1; J < N; ++J)
            if (std::abs(X[I] - X[J]) < Radius) ++Pairs;    //@pair
    return Pairs;                           //@pairend
}

// 한 번 볼 때마다 절반을 버린다
int CountHalves(int N)  //@half0
{
    int Steps = 0;
    while (N > 1)
    {
        N /= 2;                             //@half
        ++Steps;
    }
    return Steps;                           //@halfend
}
//>
