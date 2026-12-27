#include <vector>

struct Move { int DX = 0, DY = 0; };

//<
class Mover     //@init
{
public:
    int X = 1, Y = 1;

    void Do(Move M)
    {
        X += M.DX;                  //@do
        Y += M.DY;                  //@do
        Done.push_back(M);          //@do
        Undone.clear();             //@clear
    }

    bool Undo()
    {
        if (Done.empty()) return false;     //@noundo
        const Move M = Done.back();         //@undo
        Done.pop_back();                    //@undo
        X -= M.DX;                          //@undo
        Y -= M.DY;                          //@undo
        Undone.push_back(M);                //@undo
        return true;
    }

    bool Redo()
    {
        if (Undone.empty()) return false;   //@noredo
        const Move M = Undone.back();       //@redo
        Undone.pop_back();                  //@redo
        X += M.DX;                          //@redo
        Y += M.DY;                          //@redo
        Done.push_back(M);                  //@redo
        return true;
    }

private:
    std::vector<Move> Done, Undone;     // 스택 두 개
};
//>
