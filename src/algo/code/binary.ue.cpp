#include "CoreMinimal.h"

// 값을 이진수 글자로 바꾼다. 비트를 확인할 때 로그로 찍는다.
FString ToBinary(uint8 Value)
{
    FString Out;
    for (int32 I = 7; I >= 0; --I)
        Out.AppendChar((Value >> I) & 1 ? TEXT('1') : TEXT('0'));
    return Out;
}

// 색 하나를 32비트 수에 담는다. 채널마다 여덟 칸씩 쓴다.
uint32 PackColor(FColor Color)
{
    return (uint32(Color.R) << 24) | (uint32(Color.G) << 16)
         | (uint32(Color.B) << 8) | uint32(Color.A);
}

int32 CountOn(uint32 Value)
{
    return FMath::CountBits(Value);
}
