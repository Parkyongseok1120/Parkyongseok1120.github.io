#include "Components/PrimitiveComponent.h"
#include "GameFramework/Actor.h"

// 화면 아래쪽에 있을수록 나중에 그린다. 순서가 바뀐 것만 값을 고친다.
class FDrawOrder
{
public:
    void Add(UPrimitiveComponent* Sprite) { Sprites.Add(Sprite); }

    void Update()
    {
        Sprites.RemoveAll([](const TWeakObjectPtr<UPrimitiveComponent>& S) { return !S.IsValid(); });
        for (int32 I = 1; I < Sprites.Num(); ++I)
            for (int32 J = I; J > 0 && Depth(J - 1) > Depth(J); --J)
                Sprites.Swap(J - 1, J);

        for (int32 I = 0; I < Sprites.Num(); ++I)
            if (Sprites[I]->TranslucencySortPriority != I)
                Sprites[I]->SetTranslucentSortPriority(I);
    }

private:
    // 카메라가 -X 쪽에서 볼 때 X가 작을수록 앞이다
    double Depth(int32 I) const { return -Sprites[I]->GetOwner()->GetActorLocation().X; }
    TArray<TWeakObjectPtr<UPrimitiveComponent>> Sprites;
};
