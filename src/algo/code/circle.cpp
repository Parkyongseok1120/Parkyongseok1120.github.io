//<
struct Circle { float X, Y, Radius; };

// 제곱끼리 비교하면 제곱근을 구하지 않아도 된다
bool Overlaps(const Circle& A, const Circle& B)
{
    const float DX = B.X - A.X;                     //@delta
    const float DY = B.Y - A.Y;                     //@delta
    const float DistSquared = DX * DX + DY * DY;    //@square
    const float Sum = A.Radius + B.Radius;          //@sum
    return DistSquared <= Sum * Sum;                //@test
}
//>
