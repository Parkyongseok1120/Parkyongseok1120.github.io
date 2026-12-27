cbuffer Object : register(b0)
{
    float4x4 World;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
};
cbuffer Material : register(b3)
{
    float Repeat;    // 가로와 세로로 반복할 횟수
    float Pattern;   // 0 칸 안의 자리, 1 줄무늬, 2 바둑판, 3 점
};

struct VSInput
{
    float3 posOS : POSITION;
    float2 uv    : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float2 uv    : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 곱하면 0 ~ Repeat가 되고, 정수와 소수로 나눈다
    float2 t      = i.uv * Repeat;
    float2 cell   = floor(t);   // 몇 번째 칸인지
    float2 inside = frac(t);    // 칸 안에서 어디인지. 칸마다 0 ~ 1

    // 2. 칸 하나에 그릴 모양을 정하면 모든 칸에 똑같이 나온다
    float3 color = float3(inside.x, inside.y, 0);
    float  mask  = step(0.5, inside.x);                                     // 줄무늬
    if (Pattern > 1.5)
        mask = frac((cell.x + cell.y) * 0.5) * 2;                           // 바둑판
    if (Pattern > 2.5)
        mask = 1 - smoothstep(0.3, 0.32, length(inside - 0.5));             // 점

    if (Pattern > 0.5)
        color = float3(mask, mask, mask);

    return float4(color, 1);
}
