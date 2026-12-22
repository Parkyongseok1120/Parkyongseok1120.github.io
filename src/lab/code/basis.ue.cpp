#include "GameFramework/Actor.h"

// 적이 앞, 오른쪽, 위로 얼마나 떨어져 있는지. 단위는 cm다.
FVector OffsetFromMe(const AActor* Me, const AActor* Enemy)
{
    const FVector To = Enemy->GetActorLocation() - Me->GetActorLocation();
    return FVector(FVector::DotProduct(To, Me->GetActorForwardVector()),
                   FVector::DotProduct(To, Me->GetActorRightVector()),
                   FVector::DotProduct(To, Me->GetActorUpVector()));
}

// 같은 계산을 하는 함수가 있다.
FVector OffsetFromMeShort(const AActor* Me, const AActor* Enemy)
{
    const FVector To = Enemy->GetActorLocation() - Me->GetActorLocation();
    return Me->GetActorTransform().InverseTransformVectorNoScale(To);
}

// 경사면 위에 세우는 회전. Z는 법선에 맞추고 X는 앞을 최대한 유지한다.
FRotator StandOnSlope(const AActor* Actor, const FHitResult& Ground)
{
    return FRotationMatrix::MakeFromZX(Ground.ImpactNormal,
                                       Actor->GetActorForwardVector())
        .Rotator();
}
