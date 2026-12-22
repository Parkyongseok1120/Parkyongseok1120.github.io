#include "GameFramework/Actor.h"

// 총구의 월드 위치. 위치는 크기, 회전, 이동을 모두 적용한다.
FVector MuzzleLocation(const AActor* Gun)
{
    return Gun->GetActorTransform().TransformPosition(FVector(80, 0, 10));
}

// 총알이 날아갈 방향. 방향에는 크기와 이동을 적용하지 않는다.
FVector ShootDirection(const AActor* Gun, const FVector& LocalDirection)
{
    return Gun->GetActorTransform().TransformVectorNoScale(LocalDirection);
}

// 손에 붙인 무기. 왼쪽에 있는 WeaponOffset이 먼저 적용된다.
FTransform WeaponToWorld(const FTransform& WeaponOffset,
                         const FTransform& HandToWorld)
{
    return WeaponOffset * HandToWorld;
}

// 배율 하나나 셋이 음수면 메시가 뒤집혀 있다.
bool IsMirrored(const AActor* Actor)
{
    return Actor->GetActorTransform().GetDeterminant() < 0;
}
