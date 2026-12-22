#include "Camera/CameraComponent.h"
#include "GameFramework/PlayerController.h"

// 조준할 때 시야각을 좁혀 확대한다.
void UpdateZoom(UCameraComponent* Camera, bool bAiming, float DeltaTime)
{
    const float Target = bAiming ? 40.f : 90.f;
    Camera->SetFieldOfView(
        FMath::FInterpTo(Camera->FieldOfView, Target, DeltaTime, 12.f));
}

// FieldOfView는 가로 방향이다. 세로 시야각은 화면 비율로 구한다.
double VerticalFov(double HorizontalFov, double Aspect)
{
    const double T = FMath::Tan(FMath::DegreesToRadians(HorizontalFov) / 2);
    return FMath::RadiansToDegrees(2 * FMath::Atan(T / Aspect));
}

// 적의 머리 위에 표시를 붙일 화면 위치. 카메라 뒤에 있으면 false다.
bool MarkerPosition(const APlayerController* Player, const FVector& Head,
                    FVector2D& OutScreen)
{
    return Player->ProjectWorldLocationToScreen(Head, OutScreen);
}

// 화면의 한 점에서 월드로 나가는 광선의 끝점
bool RayEnd(const APlayerController* Player, const FVector2D& Screen,
            double Length, FVector& OutStart, FVector& OutEnd)
{
    FVector Direction;
    if (!Player->DeprojectScreenPositionToWorld(Screen.X, Screen.Y,
                                                OutStart, Direction))
        return false;
    OutEnd = OutStart + Direction * Length;
    return true;
}
