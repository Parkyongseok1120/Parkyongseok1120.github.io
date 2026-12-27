#include "Misc/EnumClassFlags.h"

enum class EUnitState : uint8
{
    None       = 0,
    Stunned    = 1 << 0,
    Silenced   = 1 << 1,
    Burning    = 1 << 2,
    Invincible = 1 << 3,
};
ENUM_CLASS_FLAGS(EUnitState);   // |, &, ^, ~ 를 쓸 수 있게 해 준다

bool CanCast(EUnitState State)
{
    return !EnumHasAnyFlags(State, EUnitState::Stunned | EUnitState::Silenced);
}

void ApplyStun(EUnitState& State)
{
    if (EnumHasAnyFlags(State, EUnitState::Invincible)) return;
    EnumAddFlags(State, EUnitState::Stunned);
}

void Cleanse(EUnitState& State)
{
    EnumRemoveFlags(State, EUnitState::Stunned | EUnitState::Silenced | EUnitState::Burning);
}
