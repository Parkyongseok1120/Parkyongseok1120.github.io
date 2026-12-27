#include <algorithm>
#include <vector>

struct Spot { float X = 0, Y = 0; };
constexpr int MaxDepth = 4;

//<
struct Quad
{
    float X = 0, Y = 0, Size = 0;
    std::vector<Spot> Units;    // 나뉘면 비고 Kids에 들어간다
    std::vector<Quad> Kids;     // 없거나 네 개
};

// 왼쪽 위 0, 오른쪽 위 1, 왼쪽 아래 2, 오른쪽 아래 3
Quad& KidOf(Quad& Q, Spot P)
{
    const float Half = Q.Size / 2;
    return Q.Kids[(P.X >= Q.X + Half) + 2 * (P.Y >= Q.Y + Half)];
}

void Add(Quad& Q, Spot P, int Limit, int Depth = 0)     //@init
{
    if (!Q.Kids.empty())
        return Add(KidOf(Q, P), P, Limit, Depth + 1);
    Q.Units.push_back(P);                               //@put
    if (std::ssize(Q.Units) <= Limit || Depth == MaxDepth)
        return;                                         //@built
    const float Half = Q.Size / 2;
    for (int K = 0; K < 4; ++K)                         //@split
        Q.Kids.push_back({Q.X + K % 2 * Half,           //@split
                          Q.Y + K / 2 * Half, Half});   //@split
    for (Spot Unit : Q.Units)                           //@split
        Add(KidOf(Q, Unit), Unit, Limit, Depth + 1);    //@split
    Q.Units.clear();
}

// Checked에는 거리를 잰 횟수를 더한다
void Find(const Quad& Q, Spot P, float Radius,          //@begin
          std::vector<Spot>& Out, int& Checked)
{
    // 칸 안에서 P와 가장 가까운 곳까지의 거리
    const float DX = std::max({Q.X - P.X, 0.f, P.X - Q.X - Q.Size});
    const float DY = std::max({Q.Y - P.Y, 0.f, P.Y - Q.Y - Q.Size});
    if (DX * DX + DY * DY > Radius * Radius) return;    //@skip
    for (const Quad& Kid : Q.Kids)
        Find(Kid, P, Radius, Out, Checked);             //@into
    for (Spot U : Q.Units)
    {
        ++Checked;                                      //@check
        const float X = U.X - P.X, Y = U.Y - P.Y;       //@check
        if (X * X + Y * Y <= Radius * Radius)           //@check
            Out.push_back(U);                           //@check
    }
}                                                       //@found
//>
