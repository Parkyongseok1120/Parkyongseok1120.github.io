#include "GameFramework/Actor.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Kismet/GameplayStatics.h"

// 수류탄의 예상 궤적. 부딪히는 자리까지 점을 돌려준다.
TArray<FVector> PredictGrenade(const AActor* Thrower, FVector Start,
                               FVector Velocity)
{
    FPredictProjectilePathParams Params(5.f, Start, Velocity, 3.f,
                                        ECC_Visibility);
    Params.ActorsToIgnore.Add(const_cast<AActor*>(Thrower));
    FPredictProjectilePathResult Result;
    UGameplayStatics::PredictProjectilePath(Thrower, Params, Result);

    TArray<FVector> Points;
    for (const auto& P : Result.PathData) Points.Add(P.Location);
    return Points;
}

// 점프의 최고 높이. 중력의 Z는 음수라서 부호를 바꾼다.
float JumpHeight(const UCharacterMovementComponent* Move)
{
    return FMath::Square(Move->JumpZVelocity) / (-2 * Move->GetGravityZ());
}

// 반동에서 돌아오는 스프링. 시간 간격이 커도 불어나지 않는 식을 쓴다.
struct FRecoil
{
    FVector Offset = FVector::ZeroVector;
    FVector Velocity = FVector::ZeroVector;

    void Kick(const FVector& Impulse) { Velocity += Impulse; }
    void Tick(float DeltaTime)
    {
        FMath::SpringDamper(Offset, Velocity, FVector::ZeroVector,
                            FVector::ZeroVector, DeltaTime, 4.f, 0.6f);
    }
};
