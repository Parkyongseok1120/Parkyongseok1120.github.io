// 조각마다 왼쪽 높이의 직사각형을 더한다.
template <typename Fn>
double LeftSum(Fn F, double A, double B, int Count)
{
    const double Width = (B - A) / Count;
    double Sum = 0;
    for (int I = 0; I < Count; ++I) Sum += F(A + I * Width) * Width;
    return Sum;
}

// 조각의 윗변을 곡선의 양 끝에 맞춘다. 오차가 훨씬 작다.
template <typename Fn>
double Trapezoid(Fn F, double A, double B, int Count)
{
    const double Width = (B - A) / Count;
    double Sum = (F(A) + F(B)) / 2;
    for (int I = 1; I < Count; ++I) Sum += F(A + I * Width);
    return Sum * Width;
}

// 프레임마다 직사각형을 하나씩 더하는 적분
struct Traveler
{
    Vec3 Position;
    float Distance = 0;

    void Tick(Vec3 Velocity, float DeltaTime)
    {
        Position = Position + Velocity * DeltaTime;
        Distance += Length(Velocity) * DeltaTime;
    }
};
