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
    float3 BackColor;
    float  Ratio;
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
    float3 full = Ratio < 0.3 ? ColorB : ColorA;
    float mask = step(i.uv.x, Ratio);
    float3 color = lerp(BackColor, full, mask);
    return float4(color, 1);
    // <<<
}
