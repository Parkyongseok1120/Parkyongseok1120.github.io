#include "GameFramework/Actor.h"

// 축과 각도로 만든 회전. FQuat은 라디안을 받는다.
FQuat TurnAround(const FVector& Axis, double Degrees)
{
    return FQuat(Axis.GetSafeNormal(), FMath::DegreesToRadians(Degrees));
}

// 왼쪽에 곱하면 월드의 축, 오른쪽에 곱하면 물체의 축으로 돈다.
void Spin(AActor* Actor, double Degrees, bool bWorldAxis)
{
    const FQuat Now = Actor->GetActorQuat();
    const FQuat Turn = TurnAround(FVector::UpVector, Degrees);
    Actor->SetActorRotation(bWorldAxis ? Turn * Now : Now * Turn);
}

// 두 자세 사이. Slerp가 내적의 부호를 보고 짧은 길로 맞춰 준다.
FQuat Between(const FQuat& From, const FQuat& To, double Alpha)
{
    return FQuat::Slerp(From, To, Alpha);
}

// 물체의 위쪽을 바닥의 법선에 맞춘다.
FQuat AlignToGround(const FQuat& Now, const FVector& GroundNormal)
{
    return FQuat::FindBetweenNormals(Now.GetUpVector(), GroundNormal) * Now;
}

// 두 자세가 몇 도 떨어져 있는지
double DegreesBetween(const FQuat& A, const FQuat& B)
{
    return FMath::RadiansToDegrees(A.AngularDistance(B));
}
