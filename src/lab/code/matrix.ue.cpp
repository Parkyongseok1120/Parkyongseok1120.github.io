#include "Math/RotationMatrix.h"
#include "Math/ScaleMatrix.h"
#include "Math/TranslationMatrix.h"

// 언리얼은 벡터를 행렬의 왼쪽에 둔다. 먼저 적용할 행렬을 왼쪽에 쓴다.
FMatrix LocalToWorld(FVector Scale, FRotator Rotation, FVector Location)
{
    return FScaleMatrix(Scale) * FRotationMatrix(Rotation)
         * FTranslationMatrix(Location);
}

// 이동량은 마지막 열이 아니라 마지막 행에 있다. GetOrigin()과 같다.
FVector LocationOf(const FMatrix& M)
{
    return FVector(M.M[3][0], M.M[3][1], M.M[3][2]);
}

// 자식의 로컬 행렬에 부모의 월드 행렬을 곱하면 자식의 월드 행렬이다.
FMatrix ChildToWorld(const FMatrix& ChildLocal, const FMatrix& ParentWorld)
{
    return ChildLocal * ParentWorld;
}

// 점 여러 개에 같은 행렬을 곱한다.
void TransformPoints(const FMatrix& M, TArray<FVector>& Points)
{
    for (FVector& P : Points) P = M.TransformPosition(P);
}
