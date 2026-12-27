#include "Components/SceneComponent.h"

// 컴포넌트도 트리이다. 어디에 무엇이 붙어 있는지 깊이만큼 들여 적는다.
void PrintTree(const USceneComponent* Now, int32 Depth = 0)
{
    if (!Now) return;
    UE_LOG(LogTemp, Log, TEXT("%s%s"), *FString::ChrN(Depth * 2, TEXT(' ')), *Now->GetName());
    for (const USceneComponent* Child : Now->GetAttachChildren())
        PrintTree(Child, Depth + 1);
}

// 무기를 숨기면 무기에 붙은 이펙트도 함께 숨긴다. 둘째 값이 자식까지 내려간다.
void HideWeapon(USceneComponent* Weapon)
{
    Weapon->SetVisibility(false, true);
}
