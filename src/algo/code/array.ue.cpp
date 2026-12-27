#include "Containers/Array.h"

struct FBurn
{
    float TimeLeft = 0;
    float DamagePerSecond = 0;
};

// 끝난 효과를 지운다. 뒤에서부터 돌면 지운 뒤에도 앞의 번호가 바뀌지 않는다.
void RemoveFinished(TArray<FBurn>& Burns, float DeltaTime)
{
    for (int32 I = Burns.Num() - 1; I >= 0; --I)
    {
        Burns[I].TimeLeft -= DeltaTime;
        if (Burns[I].TimeLeft <= 0)
            Burns.RemoveAtSwap(I);   // 순서가 필요하면 RemoveAt
    }
}

// 개수를 미리 알면 자리를 한 번에 잡아서 옮기는 일을 줄인다.
TArray<FBurn> MakeBurns(int32 Count)
{
    TArray<FBurn> Burns;
    Burns.Reserve(Count);
    for (int32 I = 0; I < Count; ++I)
        Burns.Add({3.0f, 5.0f});
    return Burns;
}
