//<
enum class EnemyState { Idle, Chase, Attack };

struct EnemyRange
{
    float Sight = 6;      // 이보다 가까우면 쫓기 시작한다
    float Lose = 8;       // 이보다 멀어지면 포기한다
    float Attack = 2;     // 이보다 가까우면 공격한다
};

EnemyState NextState(EnemyState Now, float Distance,
                     const EnemyRange& Range)
{
    using enum EnemyState;
    switch (Now)
    {
    case Idle:
        if (Distance < Range.Sight) return Chase;   //@see
        break;
    case Chase:
        if (Distance < Range.Attack) return Attack; //@near
        if (Distance > Range.Lose) return Idle;     //@lose
        break;
    case Attack:
        if (Distance > Range.Attack) return Chase;  //@far
        break;
    }
    return Now;                                     //@stay
}
//>
