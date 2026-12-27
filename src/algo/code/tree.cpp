#include <string>
#include <vector>

//<
struct TreeNode
{
    std::string Name;
    std::vector<TreeNode> Children;
};

// 부모를 먼저 보고 자식으로 내려간다
void VisitParentFirst(const TreeNode& Now,          //@start
                      std::vector<std::string>& Out)
{
    Out.push_back(Now.Name);                        //@pre
    for (const TreeNode& Child : Now.Children)
        VisitParentFirst(Child, Out);               //@down
}

// 자식을 모두 본 다음 부모를 본다
void VisitChildFirst(const TreeNode& Now,           //@pstart
                     std::vector<std::string>& Out)
{
    for (const TreeNode& Child : Now.Children)
        VisitChildFirst(Child, Out);                //@pdown
    Out.push_back(Now.Name);                        //@post
}
//>
