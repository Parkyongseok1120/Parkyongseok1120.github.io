// 입력을 카메라의 yaw만큼 돌린다. Input.X가 앞, Input.Y가 오른쪽이다.
FVector MoveDirection(const FVector2D& Input, double CameraYaw)
{
    double S, C;
    FMath::SinCos(&S, &C, FMath::DegreesToRadians(CameraYaw));
    return FVector(Input.X * C - Input.Y * S, Input.X * S + Input.Y * C, 0);
}

// 같은 계산을 하는 함수가 있다. 각도의 단위는 도(°)다.
FVector2D RotateInput(const FVector2D& Input, double CameraYaw)
{
    return Input.GetRotated(CameraYaw);
}

// 둘레에 고르게 놓을 방향. sin과 cos은 한 번만 구하고 곱해 나간다.
TArray<FVector2D> EvenDirections(int32 Count)
{
    TArray<FVector2D> Out;
    double S, C;
    FMath::SinCos(&S, &C, UE_DOUBLE_TWO_PI / FMath::Max(Count, 1));
    FVector2D Dir(1, 0);
    for (int32 I = 0; I < Count; ++I)
    {
        Out.Add(Dir);
        Dir = FVector2D(Dir.X * C - Dir.Y * S, Dir.X * S + Dir.Y * C);
    }
    return Out;
}
