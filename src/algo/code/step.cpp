#include <algorithm>

//<
// 프레임이 얼마나 걸렸든 계산은 늘 같은 간격으로 한다. 시간은 밀리초이다
class FixedStep
{
public:
    explicit FixedStep(int InStep) : Step(InStep) {}    //@init

    template <typename F>
    int Advance(int FrameTime, F Simulate)
    {
        Stored += std::min(FrameTime, MaxFrame);    //@add
        int Count = 0;
        while (Stored >= Step)
        {
            Simulate(Step);                         //@run
            Stored -= Step;
            ++Count;
        }
        return Count;                               //@draw
    }

    // 다음 계산까지 얼마나 왔는지. 0 이상 1 미만
    float Alpha() const { return static_cast<float>(Stored) / Step; }

private:
    static constexpr int MaxFrame = 100;    // 오래 멈췄을 때 따라잡을 한도
    int Step;
    int Stored = 0;
};
//>
