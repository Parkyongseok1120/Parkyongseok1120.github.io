#include "CoreMinimal.h"

// 액터의 Tick에서 부른다. 프레임이 들쭉날쭉해도 계산 결과가 같다.
struct FFixedMover
{
    static constexpr double Step = 1.0 / 60.0;
    static constexpr double MaxFrame = 0.1;

    FVector Previous = FVector::ZeroVector;
    FVector Current = FVector::ZeroVector;
    FVector Velocity = FVector::ZeroVector;
    double Stored = 0;

    // 돌려주는 값은 화면에 그릴 위치
    FVector Tick(double DeltaTime)
    {
        Stored += FMath::Min(DeltaTime, MaxFrame);
        while (Stored >= Step)
        {
            Previous = Current;
            Velocity.Z -= 980.0 * Step;
            Current += Velocity * Step;
            Stored -= Step;
        }
        // 두 계산 사이를 이어서 그리면 움직임이 끊겨 보이지 않는다.
        return FMath::Lerp(Previous, Current, Stored / Step);
    }
};
