#include "Math/UnrealMathUtility.h"
#include "Math/Vector2D.h"

// FMath::Square(X)는 X * X이다.
double Hypotenuse(double A, double B)
{
    return FMath::Sqrt(FMath::Square(A) + FMath::Square(B));
}

double OtherLeg(double C, double A)
{
    return FMath::Sqrt(FMath::Max(FMath::Square(C) - FMath::Square(A), 0.0));
}

// 벡터에 넣으면 같은 계산을 Size가 해 준다.
double HypotenuseByVector(double A, double B)
{
    return FVector2D(A, B).Size();
}

// 경사로의 길이. 가로로 간 거리와 올라간 높이가 직각을 이룬다.
double RampLength(double Run, double Rise)
{
    return Hypotenuse(Run, Rise);
}
