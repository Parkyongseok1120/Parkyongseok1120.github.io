#include "Containers/RingBuffer.h"
#include "GameplayTagContainer.h"

struct FBufferedInput
{
    FGameplayTag Tag;
    double Time = 0;
};

// 누른 입력을 순서대로 모아 두었다가, 받을 수 있게 되면 앞에서부터 꺼낸다.
class FInputQueue
{
public:
    void Push(FGameplayTag Tag, double Now)
    {
        if (Inputs.Num() == MaxInputs)
            Inputs.PopFront();        // 가득 차면 가장 오래된 입력을 버린다
        Inputs.Add({Tag, Now});
    }

    bool Pop(double Now, FGameplayTag& Out)
    {
        while (!Inputs.IsEmpty())
        {
            const FBufferedInput Input = Inputs.First();
            Inputs.PopFront();
            if (Now - Input.Time > KeepSeconds) continue;   // 너무 오래된 입력
            Out = Input.Tag;
            return true;
        }
        return false;
    }

private:
    static constexpr int32 MaxInputs = 5;
    static constexpr double KeepSeconds = 0.3;
    TRingBuffer<FBufferedInput> Inputs;
};
