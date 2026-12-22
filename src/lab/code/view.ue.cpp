#include "CollisionQueryParams.h"
#include "Engine/World.h"
#include "GameFramework/Actor.h"

// 목표를 바라보는 회전
FRotator LookAtRotation(const FVector& Eye, const FVector& Target)
{
    return (Target - Eye).Rotation();
}

// 엔진이 뷰 행렬을 만드는 방법. 카메라를 원점으로 옮기고 회전을 되돌린
// 다음, X가 앞인 축을 x 오른쪽, y 위, z 앞으로 바꾼다.
FMatrix MakeViewMatrix(const FVector& Eye, const FRotator& Rotation)
{
    const FMatrix SwapAxes(FPlane(0, 0, 1, 0), FPlane(1, 0, 0, 0),
                           FPlane(0, 1, 0, 0), FPlane(0, 0, 0, 1));
    return FTranslationMatrix(-Eye) * FInverseRotationMatrix(Rotation)
         * SwapAxes;
}

// 스프링 암이 하는 계산. 벽에 막히면 막힌 자리까지만 물러난다.
FVector CameraLocation(const AActor* Player, const FVector& Pivot,
                       const FRotator& Look, double Distance)
{
    const FVector Wanted = Pivot - Look.Vector() * Distance;
    FCollisionQueryParams Params;
    Params.AddIgnoredActor(Player);
    FHitResult Hit;
    const bool bBlocked = Player->GetWorld()->SweepSingleByChannel(
        Hit, Pivot, Wanted, FQuat::Identity, ECC_Camera,
        FCollisionShape::MakeSphere(12.f), Params);
    return bBlocked ? Hit.Location : Wanted;
}
