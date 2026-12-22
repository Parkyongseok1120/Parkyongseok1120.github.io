#include "GameFramework/Controller.h"

// 인수의 순서는 pitch, yaw, roll이다. 에디터에 보이는 순서와 다르다.
const FRotator LookUp30(30, 0, 0);

// 카메라의 yaw만 써서 앞으로 가는 방향. 위를 봐도 느려지지 않는다.
FVector WalkForward(const AController* Controller)
{
    const FRotator YawOnly(0, Controller->GetControlRotation().Yaw, 0);
    return YawOnly.Vector();
}

// 위아래로 보는 각도를 제한한다. 90°를 막으면 축이 겹치지 않는다.
FRotator ClampLook(FRotator Look)
{
    Look.Pitch = FMath::ClampAngle(Look.Pitch, -80.0, 80.0);
    Look.Roll = 0;
    return Look;
}

// 1초에 Speed도씩 목표를 향해 돈다. 가까운 쪽으로 돈다.
FRotator TurnToward(const FRotator& Now, const FVector& Direction,
                    float Speed, float DeltaTime)
{
    return FMath::RInterpConstantTo(Now, Direction.Rotation(),
                                    DeltaTime, Speed);
}

// 축 하나를 중심으로 돌리는 로드리게스 공식
FVector TurnAroundUp(const FVector& Direction, double Degrees)
{
    return Direction.RotateAngleAxis(Degrees, FVector::UpVector);
}
