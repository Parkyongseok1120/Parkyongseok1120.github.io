#include "Containers/Array.h"

struct FScheduled
{
    double Time = 0;
    TFunction<void()> Run;

    // TArray의 힙은 < 로 비교해서 작은 것을 맨 앞에 둔다.
    bool operator<(const FScheduled& Other) const { return Time < Other.Time; }
};

// 시간이 된 일만 앞에서부터 꺼내 실행한다.
class FSchedule
{
public:
    void Add(double Time, TFunction<void()> Run)
    {
        Heap.HeapPush({Time, MoveTemp(Run)});
    }

    void Tick(double Now)
    {
        while (!Heap.IsEmpty() && Heap.HeapTop().Time <= Now)
        {
            FScheduled Next;
            Heap.HeapPop(Next);
            Next.Run();
        }
    }

private:
    TArray<FScheduled> Heap;
};
