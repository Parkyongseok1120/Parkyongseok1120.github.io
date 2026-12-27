#include "GameFramework/Actor.h"

// 물리 엔진을 쓰지 않고 두 액터의 상자가 겹치는지 본다.
bool BoxesOverlap(const AActor* A, const AActor* B)
{
    const FBox BoxA = A->GetComponentsBoundingBox();
    const FBox BoxB = B->GetComponentsBoundingBox();
    return BoxA.Intersect(BoxB);
}

// 겹친 A를 가장 짧은 축으로 밀어낸다.
FVector PushOut(const FBox& A, const FBox& B)
{
    if (!A.Intersect(B)) return FVector::ZeroVector;

    FVector Best = FVector::ZeroVector;
    double BestSize = TNumericLimits<double>::Max();
    for (int32 Axis = 0; Axis < 3; ++Axis)
    {
        const double Minus = B.Min[Axis] - A.Max[Axis];   // 0 이하
        const double Plus = B.Max[Axis] - A.Min[Axis];    // 0 이상
        const double Move = -Minus < Plus ? Minus : Plus;
        if (FMath::Abs(Move) < BestSize)
        {
            BestSize = FMath::Abs(Move);
            Best = FVector::ZeroVector;
            Best[Axis] = Move;
        }
    }
    return Best;
}
