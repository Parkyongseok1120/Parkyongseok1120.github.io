#include <vector>

struct Unit
{
    int Id = 0;
    float Y = 0;    // 발의 위치. 클수록 앞에 있다
};

//<
// 지난 프레임의 순서를 그대로 받아서 어긋난 것만 옮긴다
int SortForDraw(std::vector<Unit>& Units)           //@init
{
    int Moves = 0;
    const int Count = static_cast<int>(Units.size());
    for (int I = 1; I < Count; ++I)
    {
        const Unit Now = Units[I];
        int J = I;
        while (J > 0 && Units[J - 1].Y > Now.Y)
        {
            Units[J] = Units[J - 1];                //@shift
            --J;                                    //@shift
            ++Moves;
        }
        Units[J] = Now;                             //@put
    }
    return Moves;                                   //@done
}
//>
