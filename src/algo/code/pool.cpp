#include <vector>

struct Bullet
{
    bool Active = false;
    float X = 0;
    float Life = 0;
};

//<
// 총알을 미리 만들어 두고 돌려 쓴다
class BulletPool
{
public:
    explicit BulletPool(int Size) : Bullets(Size)
    {
        for (int Id = Size - 1; Id >= 0; --Id)
            Free.push_back(Id);             //@init
    }

    int Acquire()
    {
        if (Free.empty()) return -1;        //@none
        const int Id = Free.back();         //@take
        Free.pop_back();
        Bullets[Id] = Bullet{};             // 앞에 쓰던 값을 지운다
        Bullets[Id].Active = true;
        return Id;
    }

    void Release(int Id)
    {
        if (!Bullets[Id].Active) return;    // 두 번 돌려주는 것을 막는다
        Bullets[Id].Active = false;         //@back
        Free.push_back(Id);
    }

private:
    std::vector<Bullet> Bullets;
    std::vector<int> Free;                  // 쉬고 있는 총알의 번호
};
//>
