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
    float3 BackColor;
    float3 CircleColor;
    float  Radius;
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
    // >>> 여기에 쓰기
    float d = length(i.uv - 0.5);
    float big = step(d, Radius);
    float small = step(d, Radius - Width);
    float ring = big - small;
    float3 color = lerp(BackColor, CircleColor, ring);
    return float4(color, 1);
    // <<<
}
