#include "Engine/World.h"
#include "GameFramework/Actor.h"

// 액터를 만들고 지우는 대신 숨겼다가 다시 쓴다.
class FActorPool
{
public:
    AActor* Acquire(UWorld* World, TSubclassOf<AActor> Class, const FTransform& Where)
    {
        while (!Free.IsEmpty())
        {
            AActor* Actor = Free.Pop().Get();
            if (!Actor) continue;     // 레벨이 바뀌면서 사라진 액터
            Actor->SetActorTransform(Where, false, nullptr, ETeleportType::ResetPhysics);
            SetActive(Actor, true);
            return Actor;
        }
        return World->SpawnActor<AActor>(Class, Where);
    }

    void Release(AActor* Actor)
    {
        SetActive(Actor, false);
        Free.AddUnique(Actor);        // 두 번 돌려줘도 한 번만 들어간다
    }

private:
    static void SetActive(AActor* Actor, bool bActive)
    {
        Actor->SetActorHiddenInGame(!bActive);
        Actor->SetActorEnableCollision(bActive);
        Actor->SetActorTickEnabled(bActive);
    }
    TArray<TWeakObjectPtr<AActor>> Free;
};
