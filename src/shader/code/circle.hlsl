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
    float  Radius;         // 판의 가로 길이가 1
    float3 BackColor;
    float  Feather;        // 경계를 흐리는 폭
    float2 Center;         // 원의 중심
    float  ShowDistance;   // 1이면 거리를 그대로 보인다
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
    // 1. 원의 중심에서 얼마나 떨어졌는지 구한다
    float d = length(i.uv - Center);

    // 2. 반지름보다 가까우면 1, 멀면 0으로 만든다
    float mask = 1 - smoothstep(Radius, Radius + Feather, d);

    // 3. 0이면 배경색, 1이면 원의 색을 고른다
    float3 color = lerp(BackColor, CircleColor, mask);

    if (ShowDistance > 0.5)
        color = float3(d, d, d);

    return float4(color, 1);
}
