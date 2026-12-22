#include "GameFramework/Actor.h"

// 월드의 점을 액터 기준의 좌표로 바꾼다. 역행렬을 곱하는 것과 같다.
FVector ToActorSpace(const AActor* Actor, const FVector& WorldPoint)
{
    return Actor->GetActorTransform().InverseTransformPosition(WorldPoint);
}

// 부모 기준의 상대 트랜스폼. 자식 * 부모의 역변환이다.
FTransform RelativeTo(const FTransform& Child, const FTransform& Parent)
{
    return Child.GetRelativeTransform(Parent);
}

// 행렬식이 0에 가까우면 되돌릴 수 없으므로 먼저 검사한다.
bool TryInverse(const FMatrix& M, FMatrix& Out)
{
    if (FMath::IsNearlyZero(M.Determinant())) return false;
    Out = M.Inverse();
    return true;
}

// 회전만 있는 행렬은 전치행렬이 역행렬이라 나눗셈이 필요 없다.
FMatrix InverseOfRotation(const FRotator& Rotation)
{
    return FRotationMatrix(Rotation).GetTransposed();
}
