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
    float Line;   // 몇 번째 줄을 볼지. 1 ~ 8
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
    float2 uv = i.uv;

    float x = uv.x;                                    // 1번
    if (Line > 1.5) x = 1 - uv.y;                      // 2번
    if (Line > 2.5) x = step(0.5, uv.x);               // 3번
    if (Line > 3.5) x = frac(uv.x * 4);                // 4번
    if (Line > 4.5) x = length(uv - 0.5);              // 5번
    if (Line > 5.5) x = step(length(uv - 0.5), 0.3);   // 6번
    if (Line > 6.5) x = step(0.5, uv.x) * step(0.5, uv.y);   // 7번
    if (Line > 7.5) x = abs(uv.x - 0.5) * 2;           // 8번

    return float4(x, x, x, 1);
}
