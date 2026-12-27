#include "CoreMinimal.h"

struct FSkillRow
{
    FName Name;
    TArray<FName> Needs;    // 먼저 배워야 하는 스킬
};

// 배울 수 없는 스킬의 이름을 돌려준다. 자료를 확인하는 테스트에서 부른다.
TArray<FName> FindStuckSkills(const TArray<FSkillRow>& Rows)
{
    TMap<FName, int32> Left;
    TMap<FName, TArray<FName>> Opens;
    TArray<FName> Ready;
    for (const FSkillRow& Row : Rows)
    {
        Left.Add(Row.Name, Row.Needs.Num());
        if (Row.Needs.IsEmpty()) Ready.Add(Row.Name);
        for (FName Need : Row.Needs) Opens.FindOrAdd(Need).Add(Row.Name);
    }

    for (int32 I = 0; I < Ready.Num(); ++I)     // 도는 동안 뒤에 더해진다
    {
        const FName Now = Ready[I];
        Left.Remove(Now);
        if (const TArray<FName>* List = Opens.Find(Now))
            for (FName Next : *List)
                if (int32* Count = Left.Find(Next); Count && --*Count == 0)
                    Ready.Add(Next);
    }

    TArray<FName> Stuck;
    Left.GetKeys(Stuck);
    return Stuck;
}
