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
    float3 CircleColor;
    float  Radius;       // 판의 가로 길이가 1
    float3 BackColor;
    float  Feather;      // 경계를 흐리는 폭
    float  Show;         // 0 거리, 1 바로 자르기, 2 부드럽게 자르기, 3 두 색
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
    // 1. 한가운데에서 얼마나 떨어졌는지 구한다
    float d = length(i.uv - 0.5);

    // 2. 반지름보다 가까우면 1, 멀면 0
    float hard = 1 - step(Radius, d);

    // 3. 경계의 폭만큼 부드럽게 잇는다
    float mask = 1 - smoothstep(Radius, Radius + Feather, d);

    // 4. 0이면 배경색, 1이면 원의 색
    float3 color = lerp(BackColor, CircleColor, mask);

    if (Show < 2.5) color = float3(mask, mask, mask);
    if (Show < 1.5) color = float3(hard, hard, hard);
    if (Show < 0.5) color = float3(d, d, d);

    return float4(color, 1);
}
