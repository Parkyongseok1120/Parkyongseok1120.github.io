#include "Components/SkeletalMeshComponent.h"
#include "GameFramework/Actor.h"

struct FPartNode
{
    int32 Parent = INDEX_NONE;      // 부모는 언제나 자기보다 앞에 있다
    FTransform Local;
};

// 부모의 월드 변환에 자식의 로컬 변환을 잇는다. 왼쪽이 먼저 적용된다.
TArray<FTransform> ToWorld(const TArray<FPartNode>& Parts, const FTransform& Root)
{
    TArray<FTransform> World;
    World.Reserve(Parts.Num());
    for (const FPartNode& Now : Parts)
        World.Add(Now.Local * (Now.Parent == INDEX_NONE ? Root : World[Now.Parent]));
    return World;
}

// 엔진에서는 소켓에 붙이면 이 계산을 대신한다.
void HoldWeapon(AActor* Weapon, USkeletalMeshComponent* Mesh)
{
    Weapon->AttachToComponent(Mesh,
        FAttachmentTransformRules::SnapToTargetNotIncludingScale, TEXT("hand_r"));
}
