#include "Containers/Queue.h"

// 갈 수 있는 칸과 걸음 수를 돌려준다. CanEnter가 벽과 다른 유닛을 판단한다.
TMap<FIntPoint, int32> FindReach(FIntPoint Start, int32 Move,
    TFunctionRef<bool(FIntPoint)> CanEnter)
{
    static const FIntPoint Sides[] = {{1, 0}, {0, 1}, {-1, 0}, {0, -1}};

    TMap<FIntPoint, int32> Steps;
    TQueue<FIntPoint> Wait;
    Steps.Add(Start, 0);
    Wait.Enqueue(Start);

    FIntPoint Now;
    while (Wait.Dequeue(Now))
    {
        const int32 Used = Steps[Now];
        if (Used == Move) continue;
        for (const FIntPoint& Side : Sides)
        {
            const FIntPoint Next = Now + Side;
            if (Steps.Contains(Next) || !CanEnter(Next)) continue;
            Steps.Add(Next, Used + 1);
            Wait.Enqueue(Next);
        }
    }
    return Steps;
}
