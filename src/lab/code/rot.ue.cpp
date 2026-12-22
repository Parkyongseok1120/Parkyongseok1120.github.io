#include "Components/PrimitiveComponent.h"

// 무게중심을 낮춰 차가 잘 넘어지지 않게 한다. 원래 자리에서 옮길 양이다.
void LowerCenterOfMass(UPrimitiveComponent* Body, float Centimeters)
{
    Body->SetCenterOfMass(FVector(0, 0, -Centimeters));
}

// 문을 원하는 각가속도로 돌리는 데 드는 토크. 관성의 단위는 kg·cm²다.
void PushDoor(UPrimitiveComponent* Door, float RadiansPerSecond2)
{
    const float Inertia = Door->GetInertiaTensor().Z;
    Door->AddTorqueInRadians(FVector(0, 0, Inertia * RadiansPerSecond2));
}

// 마지막 인수가 true면 토크가 아니라 각가속도로 받아 관성과 상관없이 돈다.
void SpinPickup(UPrimitiveComponent* Item, float RadiansPerSecond2)
{
    Item->AddTorqueInRadians(FVector(0, 0, RadiansPerSecond2), NAME_None,
                             true);
}

// 월드에서 본 무게중심이 발판 안에 있으면 넘어지지 않는다.
bool IsBalanced(const UPrimitiveComponent* Body, const FBox& Support)
{
    return Support.IsInsideXY(Body->GetCenterOfMass());
}
