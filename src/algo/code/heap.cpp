#include <utility>
#include <vector>

//<
// 가장 작은 값이 늘 맨 앞에 있다. I의 부모는 (I - 1) / 2
class MinHeap       //@init
{
public:
    void Push(int Value)
    {
        A.push_back(Value);                         //@push
        int I = Size() - 1;
        while (I > 0 && A[I] < A[(I - 1) / 2])
        {
            std::swap(A[I], A[(I - 1) / 2]);        //@up
            I = (I - 1) / 2;
        }
    }

    // 비어 있지 않을 때만 부른다
    int Pop()
    {
        const int Top = A.front();                  //@top
        A.front() = A.back();
        A.pop_back();                               //@last
        int I = 0;
        while (true)
        {
            int Small = I;
            for (int Child : {I * 2 + 1, I * 2 + 2})
                if (Child < Size() && A[Child] < A[Small])
                    Small = Child;
            if (Small == I) return Top;             //@stop
            std::swap(A[I], A[Small]);              //@down
            I = Small;
        }
    }

    int Size() const { return static_cast<int>(A.size()); }

private:
    std::vector<int> A;
};
//>
