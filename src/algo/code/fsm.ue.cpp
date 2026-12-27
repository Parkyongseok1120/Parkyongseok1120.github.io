#include "GameFramework/Actor.h"

enum class EEnemyState : uint8 { Idle, Chase, Attack };

// 상태를 바꾸는 곳을 함수 하나로 모으면 들어갈 때와 나갈 때 할 일을 빠뜨리지 않는다.
class FEnemyBrain
{
public:
    TFunction<void(EEnemyState)> OnExit;
    TFunction<void(EEnemyState)> OnEnter;

    void Tick(const AActor* Self, const AActor* Target)
    {
        const double Distance = Self->GetDistanceTo(Target);
        switch (State)
        {
        case EEnemyState::Idle:
            if (Distance < 600) Change(EEnemyState::Chase);
            break;
        case EEnemyState::Chase:
            if (Distance < 200) Change(EEnemyState::Attack);
            else if (Distance > 800) Change(EEnemyState::Idle);
            break;
        case EEnemyState::Attack:
            if (Distance > 200) Change(EEnemyState::Chase);
            break;
        }
    }

private:
    void Change(EEnemyState Next)
    {
        if (OnExit) OnExit(State);
        State = Next;
        if (OnEnter) OnEnter(State);
    }
    EEnemyState State = EEnemyState::Idle;
};
