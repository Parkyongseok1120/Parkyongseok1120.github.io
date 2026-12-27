#include <array>

//<
// 먼저 넣은 것이 먼저 나온다. 칸을 원처럼 이어서 쓴다
template <typename T, int Capacity>
class RingQueue     //@init
{
public:
    bool Push(const T& Value)
    {
        if (Count == Capacity) return false;        //@full
        Items[(Head + Count) % Capacity] = Value;   //@push
        ++Count;
        return true;
    }
    bool Pop(T& Out)
    {
        if (Count == 0) return false;               //@empty
        Out = Items[Head];                          //@pop
        Head = (Head + 1) % Capacity;               //@pop
        --Count;
        return true;
    }

private:
    std::array<T, Capacity> Items{};
    int Head = 0;     // 다음에 꺼낼 칸
    int Count = 0;    // 들어 있는 개수
};
//>
