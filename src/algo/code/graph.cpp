#include <vector>

//<
// 점마다 바로 갈 수 있는 점의 번호를 적어 둔다
class Graph
{
public:
    explicit Graph(int Count) : Links(Count) {}     //@init

    // 오가는 길
    void Connect(int A, int B)
    {
        Links[A].push_back(B);                      //@a
        Links[B].push_back(A);                      //@b
    }
    // 한쪽으로만 가는 길
    void ConnectOneWay(int From, int To)
    {
        Links[From].push_back(To);                  //@a
    }
    const std::vector<int>& Next(int Now) const
    {
        return Links[Now];                          //@next
    }

private:
    std::vector<std::vector<int>> Links;
};
//>
