#include "Containers/Queue.h"

// 시작 방에서 닿지 못하는 방을 찾는다. 던전을 만든 뒤에 확인하는 데 쓴다.
TArray<FName> FindLostRooms(const TMap<FName, TArray<FName>>& Doors, FName Start)
{
    TSet<FName> Seen;
    TQueue<FName> Wait;
    Seen.Add(Start);
    Wait.Enqueue(Start);

    FName Now;
    while (Wait.Dequeue(Now))
    {
        const TArray<FName>* Next = Doors.Find(Now);
        if (!Next) continue;
        for (FName Room : *Next)
        {
            bool bAlready = false;
            Seen.Add(Room, &bAlready);
            if (!bAlready) Wait.Enqueue(Room);      // 담을 때 적어 두면 두 번 담기지 않는다
        }
    }

    TArray<FName> Lost;
    for (const TPair<FName, TArray<FName>>& Pair : Doors)
        if (!Seen.Contains(Pair.Key)) Lost.Add(Pair.Key);
    return Lost;
}
