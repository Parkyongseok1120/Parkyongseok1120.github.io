#include <memory>

//<
struct BstNode
{
    int Key = 0;
    std::unique_ptr<BstNode> Left, Right;
};

// 비교할 때마다 한쪽만 남긴다
const BstNode* Find(const BstNode* Now, int Key)            //@start
{
    while (Now)
    {
        if (Key == Now->Key) return Now;                    //@hit
        Now = Key < Now->Key ? Now->Left.get()              //@go
                             : Now->Right.get();            //@go
    }
    return nullptr;                                         //@none
}

// 찾는 길을 따라가서 빈자리에 놓는다
void Add(std::unique_ptr<BstNode>& Now, int Key)            //@astart
{
    if (!Now)
    {
        Now = std::make_unique<BstNode>();                  //@add
        Now->Key = Key;                                     //@add
        return;
    }
    Add(Key < Now->Key ? Now->Left : Now->Right, Key);      //@down
}
//>
