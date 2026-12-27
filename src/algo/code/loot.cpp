#include <numeric>
#include <random>
#include <vector>

//<
// Roll은 0 이상이고 가중치의 합보다 작은 정수이다
int PickWeighted(const std::vector<int>& Weights, int Roll)
{
    for (int I = 0; I < static_cast<int>(Weights.size()); ++I)
    {
        if (Roll < Weights[I]) return I;    //@hit
        Roll -= Weights[I];                 //@minus
    }
    return -1;
}

// 가중치의 합은 1 이상이어야 한다
int Draw(const std::vector<int>& Weights, std::mt19937& Random)
{
    const int Total = std::accumulate(Weights.begin(), Weights.end(), 0);
    std::uniform_int_distribution<int> Dice(0, Total - 1);
    return PickWeighted(Weights, Dice(Random));     //@roll
}
//>
