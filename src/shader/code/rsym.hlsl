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
    float  Width;
    float3 ColorA;
    float3 ColorB;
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
    float x = i.uv.x;
    float edge = Width;
    edge += 0.1;
    bool inside = x < edge;
    float3 color = inside ? ColorA : ColorB;
    if (i.uv.y > 0.5 && inside)
    {
        color *= 0.5;
    }
    return float4(color, 1);
}
