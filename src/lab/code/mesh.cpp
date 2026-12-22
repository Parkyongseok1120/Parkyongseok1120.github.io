#include <array>
#include <cmath>
#include <map>
#include <utility>
#include <vector>

struct Mesh
{
    std::vector<Vec3> Vertices;
    std::vector<std::array<int, 3>> Triangles;
};

// 삼각형마다 원점과 이은 사면체의 부피를 부호까지 더한다.
double SignedVolume(const Mesh& M)
{
    double Sum = 0;
    for (const auto& T : M.Triangles)
    {
        const Vec3 A = M.Vertices[T[0]], B = M.Vertices[T[1]];
        Sum += Dot(A, Cross(B, M.Vertices[T[2]])) / 6;
    }
    return Sum;
}

// 닫힌 메시인지. 위치가 같은 꼭짓점은 하나로 보고 변을 센다.
bool IsClosed(const Mesh& M, float Tolerance = 0.001f)
{
    std::map<std::array<long long, 3>, int> Ids;
    const auto IdOf = [&](int Index)
    {
        const Vec3 V = M.Vertices[Index];
        return Ids.try_emplace({std::llround(V.X / Tolerance),
                                std::llround(V.Y / Tolerance),
                                std::llround(V.Z / Tolerance)},
                               static_cast<int>(Ids.size())).first->second;
    };
    std::map<std::pair<int, int>, int> Edges;
    for (const auto& T : M.Triangles)
        for (int I = 0; I < 3; ++I)
            ++Edges[std::minmax({IdOf(T[I]), IdOf(T[(I + 1) % 3])})];
    for (const auto& [Edge, Count] : Edges)
        if (Count != 2) return false;
    return !Edges.empty();
}

// 부피(cm³)에 밀도(g/cm³)를 곱한 무게와 원가. 반올림은 마지막에 한다.
long long PriceOf(double Volume, double Density, double PricePerKg)
{
    const double Kg = Volume * Density / 1000;
    return std::llround(Kg * PricePerKg);
}
