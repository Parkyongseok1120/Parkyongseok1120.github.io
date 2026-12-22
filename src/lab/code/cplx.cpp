#include <cmath>

// Re + Im × i
struct Complex
{
    float Re = 1, Im = 0;

    // i × i가 -1이라서 Im끼리 곱한 값은 빼진다.
    Complex operator*(Complex B) const
    {
        return {Re * B.Re - Im * B.Im, Re * B.Im + Im * B.Re};
    }
};

// 오일러 공식. 크기가 1인 복소수가 회전을 나타낸다.
Complex FromAngle(float Degrees)
{
    const float R = ToRadians(Degrees);
    return {std::cos(R), std::sin(R)};
}

// 벡터를 복소수로 보고 곱하면 그 각도만큼 돌아간다.
Vec2 Rotate(Vec2 V, Complex Rotation)
{
    const Complex Out = Complex{V.X, V.Y} * Rotation;
    return {Out.Re, Out.Im};
}

// 켤레를 곱하면 반대로 돈다.
Complex Conjugate(Complex Z) { return {Z.Re, -Z.Im}; }

// 급수를 Terms개까지 더한 e^(iθ). 오일러 공식을 확인할 때 쓴다.
Complex ExpSeries(float Radians, int Terms)
{
    Complex Sum{0, 0}, Term{1, 0};
    for (int N = 0; N < Terms; ++N)
    {
        Sum = {Sum.Re + Term.Re, Sum.Im + Term.Im};
        Term = Term * Complex{0, Radians / (N + 1)};
    }
    return Sum;
}
