#include "DynamicMesh/DynamicMesh3.h"
#include "Engine/StaticMesh.h"
#include "MeshQueries.h"
#include "StaticMeshResources.h"

// 스태틱 메시의 부피(cm³). 게임 실행 중에 쓰려면 메시의 Allow CPU Access를
// 켜야 한다. 언리얼의 메시는 반대로 감겨 있어 부호를 바꾼다.
double MeshVolume(const UStaticMesh* Mesh)
{
    const FStaticMeshLODResources& Lod =
        Mesh->GetRenderData()->LODResources[0];
    const FPositionVertexBuffer& Positions =
        Lod.VertexBuffers.PositionVertexBuffer;
    const FIndexArrayView Indices = Lod.IndexBuffer.GetArrayView();

    double Sum = 0;
    for (int32 I = 0; I + 2 < Indices.Num(); I += 3)
    {
        const FVector A(Positions.VertexPosition(Indices[I]));
        const FVector B(Positions.VertexPosition(Indices[I + 1]));
        const FVector C(Positions.VertexPosition(Indices[I + 2]));
        Sum -= FVector::DotProduct(A, FVector::CrossProduct(B, C)) / 6;
    }
    return Sum;
}

// 스케일을 적용한 부피는 세 축의 배율을 곱한 만큼 달라진다.
double ScaledVolume(double Volume, const FVector& Scale)
{
    return Volume * FMath::Abs(Scale.X * Scale.Y * Scale.Z);
}

// 다이내믹 메시는 닫혔는지 검사하는 함수와 부피를 구하는 함수가 있다.
bool TryGetVolume(const UE::Geometry::FDynamicMesh3& Mesh, double& Out)
{
    using FQueries = UE::Geometry::TMeshQueries<UE::Geometry::FDynamicMesh3>;
    if (!Mesh.IsClosed()) return false;
    Out = FQueries::GetVolumeArea(Mesh).X;
    return true;
}
