#include <vector>

//<
// Need[L]은 L + 1레벨에 필요한 경험치이고 작은 값부터 놓여 있다
int FindLevel(const std::vector<int>& Need, int Exp)
{
    int Low = 0;
    int High = static_cast<int>(Need.size());   //@init

    while (Low < High)
    {
        const int Mid = Low + (High - Low) / 2; //@mid
        if (Need[Mid] <= Exp)
            Low = Mid + 1;                      //@right
        else
            High = Mid;                         //@left
    }
    return Low;                                 //@done
}
//>
