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
    float  Radius;
    float3 CircleColor;
    float3 BackColor;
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

float Circle(float2 p, float2 center, float radius)
{
    float d = length(p - center);
    return step(d, radius);
}

float4 PSMain(VSOutput i) : SV_Target
{
    float left  = Circle(i.uv, float2(0.3, 0.5), Radius);
    float right = Circle(i.uv, float2(0.7, 0.5), Radius);
    float both  = max(left, right);
    float3 color = lerp(BackColor, CircleColor, both);
    return float4(color, 1);
}
