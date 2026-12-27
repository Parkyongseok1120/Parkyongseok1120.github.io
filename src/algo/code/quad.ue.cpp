#include "GameFramework/Actor.h"
#include "GenericQuadTree.h"

// 엔진에 있는 사분 트리에 액터를 넣고 네모 안의 것을 찾는다.
class FActorQuadTree
{
public:
    explicit FActorQuadTree(const FBox2D& World) : Tree(World, 500.0) {}

    void Add(AActor* Actor)
    {
        Tree.Insert(Actor, BoundsOf(Actor));
    }

    // 네모로 먼저 고르고 실제 거리로 한 번 더 거른다
    TArray<AActor*> FindNear(const FVector& Center, double Radius) const
    {
        const FVector2D Half(Radius, Radius), Mid(Center);
        TArray<AActor*> Out;
        Tree.GetElements(FBox2D(Mid - Half, Mid + Half), Out);
        Out.RemoveAll([&](const AActor* Actor)
        {
            return FVector::DistSquared2D(Actor->GetActorLocation(), Center) > Radius * Radius;
        });
        return Out;
    }

private:
    static FBox2D BoundsOf(const AActor* Actor)
    {
        const FBox Box = Actor->GetComponentsBoundingBox();
        return FBox2D(FVector2D(Box.Min), FVector2D(Box.Max));
    }

    TQuadTree<AActor*> Tree;
};
