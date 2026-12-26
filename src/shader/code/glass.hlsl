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
    float3 GlassColor;
    float  Opacity;   // 불투명한 정도. 0이면 안 보이고 1이면 뒤가 안 보인다
};

struct VSInput
{
    float3 posOS : POSITION;
};
struct VSOutput
{
    float4 posCS : SV_Position;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 섞는 일은 셰이더가 끝난 뒤에 GPU가 한다
    //   화면 = 이 색 * Opacity + 이미 그려진 색 * (1 - Opacity)
    return float4(GlassColor, Opacity);
}
