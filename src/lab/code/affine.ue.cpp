#include "Kismet/GameplayStatics.h"

// 삼각형 위의 점 P에 해당하는 UV
FVector2D UVAt(const FVector& P, const FVector (&V)[3],
               const FVector2D (&UV)[3])
{
    const FVector W = FMath::ComputeBaryCentric2D(P, V[0], V[1], V[2]);
    return UV[0] * W.X + UV[1] * W.Y + UV[2] * W.Z;
}

// 선분이 삼각형에 맞은 자리
bool HitTriangle(const FVector& Start, const FVector& End,
                 const FVector (&V)[3], FVector& OutPoint)
{
    FVector Normal;
    return FMath::SegmentTriangleIntersection(Start, End, V[0], V[1], V[2],
                                              OutPoint, Normal);
}

// 라인 트레이스로 맞은 자리의 UV. 프로젝트 설정의
// Support UV From Hit Results를 켜고 bTraceComplex로 검사해야 나온다.
bool HitUV(const FHitResult& Hit, FVector2D& OutUV)
{
    return UGameplayStatics::FindCollisionUV(Hit, 0, OutUV);
}

// w가 1이면 이동까지, 0이면 회전과 크기만 적용된다.
FVector4 TransformWithW(const FMatrix& M, const FVector& V, double W)
{
    return M.TransformFVector4(FVector4(V, W));
}
