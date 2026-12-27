#include "Containers/Queue.h"

// 열린 화면을 스택에 쌓는다. 뒤로 가기는 맨 위를 닫는다.
class FScreenStack
{
public:
    void Open(FName Screen) { Screens.Push(Screen); }

    // 남은 화면의 이름을 돌려준다. 없으면 None이다.
    FName Back()
    {
        if (!Screens.IsEmpty()) Screens.Pop();
        return Screens.IsEmpty() ? FName(NAME_None) : Screens.Top();
    }

private:
    TArray<FName> Screens;
};

// 알림을 온 순서대로 하나씩 보여 준다.
class FNoticeQueue
{
public:
    void Add(const FText& Notice) { Waiting.Enqueue(Notice); }
    bool Next(FText& Out) { return Waiting.Dequeue(Out); }

private:
    TQueue<FText> Waiting;
};
