//<
struct Node
{
    char Name = 0;
    // 다음 노드의 주소. 마지막은 없다
    Node* Next = nullptr;
};

// Index번 노드까지 앞에서부터 따라간다
Node* At(Node* Head, int Index)
{
    Node* Now = Head;           //@head
    for (int I = 0; I < Index; ++I)
        Now = Now->Next;        //@next
    return Now;                 //@found
}

// Prev 바로 뒤에 넣는다
void InsertAfter(Node* Prev, Node* New)
{
    New->Next = Prev->Next;     //@link
    Prev->Next = New;           //@join
}

// Prev 바로 뒤를 뺀다. 뒤에 노드가 있을 때만 부른다
Node* RemoveAfter(Node* Prev)
{
    Node* Old = Prev->Next;     //@old
    Prev->Next = Old->Next;     //@skip
    return Old;
}
//>
