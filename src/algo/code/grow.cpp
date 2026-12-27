#include <algorithm>
#include <memory>

//<
// 자리가 모자라면 더 큰 자리로 옮기는 배열
class IntArray
{
public:
    IntArray(bool InTwice, int Reserve)     //@init
        : Twice(InTwice), Capacity(Reserve),
          Data(std::make_unique<int[]>(Reserve)) {}

    void Add(int Value)
    {
        if (Count == Capacity) Grow();
        Data[Count] = Value;                //@put
        ++Count;
    }
    int Num() const { return Count; }       //@done
    int Max() const { return Capacity; }
    int Copied() const { return Copies; }

private:
    void Grow()
    {
        Capacity = Twice ? std::max(1, Capacity * 2)        //@new
                         : Capacity + 1;                    //@new
        auto Bigger = std::make_unique<int[]>(Capacity);    //@new
        for (int I = 0; I < Count; ++I, ++Copies)
            Bigger[I] = Data[I];            //@copy
        // 옛 자리는 지워진다
        Data = std::move(Bigger);
    }

    bool Twice;
    int Capacity;
    int Count = 0, Copies = 0;
    std::unique_ptr<int[]> Data;
};
//>
