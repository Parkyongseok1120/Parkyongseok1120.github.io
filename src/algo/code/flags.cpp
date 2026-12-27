#include <cstdint>

//<
// 상태마다 비트 하나를 쓴다
enum StateFlag : std::uint8_t
{
    Stunned    = 1 << 0,
    Silenced   = 1 << 1,
    Burning    = 1 << 2,
    Invincible = 1 << 3,
};

void Add(std::uint8_t& State, std::uint8_t Flag)
{
    State = State | Flag;               //@add
}
void Remove(std::uint8_t& State, std::uint8_t Flag)
{
    State = State & ~Flag;              //@remove
}
void Toggle(std::uint8_t& State, std::uint8_t Flag)
{
    State = State ^ Flag;               //@toggle
}
// 하나라도 켜져 있는지
bool HasAny(std::uint8_t State, std::uint8_t Flag)
{
    return (State & Flag) != 0;         //@any
}
// 모두 켜져 있는지
bool HasAll(std::uint8_t State, std::uint8_t Flag)
{
    return (State & Flag) == Flag;      //@all
}
//>
