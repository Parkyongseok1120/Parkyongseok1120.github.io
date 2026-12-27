#include "CoreMinimal.h"

// 하는 방법과 되돌리는 방법을 짝으로 쌓는다.
struct FEdit
{
    TFunction<void()> Do;
    TFunction<void()> Undo;
};

class FEditHistory
{
public:
    void Run(FEdit Edit)
    {
        Edit.Do();
        if (Done.Num() == MaxEdits) Done.RemoveAt(0);   // 가장 오래된 것을 버린다
        Done.Push(MoveTemp(Edit));
        Undone.Reset();
    }

    void Undo()
    {
        if (Done.IsEmpty()) return;
        FEdit Edit = Done.Pop();
        Edit.Undo();
        Undone.Push(MoveTemp(Edit));
    }

    void Redo()
    {
        if (Undone.IsEmpty()) return;
        FEdit Edit = Undone.Pop();
        Edit.Do();
        Done.Push(MoveTemp(Edit));
    }

private:
    static constexpr int32 MaxEdits = 100;
    TArray<FEdit> Done, Undone;
};
