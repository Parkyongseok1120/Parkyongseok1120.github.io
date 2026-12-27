#include <array>

//<
// 0번이 가장 오른쪽 비트이다
using Bits = std::array<int, 8>;

// 켜진 비트의 값만 더한다
int ToValue(const Bits& B)
{
    int Value = 0;                  //@start
    for (int I = 0; I < 8; ++I)
        if (B[I]) Value += 1 << I;  //@bit
    return Value;                   //@done
}

// 2로 나눈 나머지를 오른쪽부터 적는다. 0부터 255까지
Bits ToBits(int Value)              //@wstart
{
    Bits B{};
    for (int I = 0; I < 8; ++I)
    {
        B[I] = Value % 2;           //@mod
        Value /= 2;                 //@mod
    }
    return B;                       //@bits
}
//>
