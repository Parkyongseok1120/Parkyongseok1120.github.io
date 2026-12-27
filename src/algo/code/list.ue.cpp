#include "Containers/List.h"
#include "Containers/Map.h"

// 가장 오래 쓰지 않은 것을 버리는 목록. 쓴 것을 맨 앞으로 옮긴다.
class FRecentItems
{
public:
    explicit FRecentItems(int32 InMax) : Max(InMax) {}

    void Use(FName Item)
    {
        if (FNode** Found = Nodes.Find(Item))
        {
            // 노드를 알고 있어서 앞에서부터 따라가지 않는다
            Order.RemoveNode(*Found, false);
            Order.AddHead(*Found);
            return;
        }
        if (Order.Num() == Max)
        {
            FNode* Oldest = Order.GetTail();
            Nodes.Remove(Oldest->GetValue());
            Order.RemoveNode(Oldest);
        }
        Order.AddHead(Item);
        Nodes.Add(Item, Order.GetHead());
    }

private:
    using FNode = TDoubleLinkedList<FName>::TDoubleLinkedListNode;
    int32 Max;
    TDoubleLinkedList<FName> Order;
    TMap<FName, FNode*> Nodes;
};
