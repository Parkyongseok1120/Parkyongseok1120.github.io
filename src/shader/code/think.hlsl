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
    float3 ColorA;
    float3 ColorB;
    float3 BorderColor;
    float  Times;
    float  Width;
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
    // 질문 1. 이 픽셀은 빗금 안에 있는가
    float slant  = i.uv.x + i.uv.y;
    float cell   = frac(slant * Times);
    float stripe = step(0.5, cell);

    // 질문 2. 이 픽셀은 테두리 안에 있는가
    float2 away   = abs(i.uv - 0.5);
    float  most   = max(away.x, away.y);
    float  border = step(0.5 - Width, most);

    // 답을 색으로 바꾼다
    float3 color = lerp(ColorA, ColorB, stripe);
    color = lerp(color, BorderColor, border);
    return float4(color, 1);
}
