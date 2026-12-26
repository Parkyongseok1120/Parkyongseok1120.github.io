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
    float Red;     // 0이면 없음, 1이면 가장 밝음
    float Green;
    float Blue;
    float UseUV;   // 1이면 위치를 색에 넣는다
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
    // 1. 모든 픽셀이 같은 색을 돌려준다
    float3 color = float3(Red, Green, Blue);

    // 2. 빨강에 가로 위치, 초록에 세로 위치를 곱한다
    if (UseUV > 0.5)
        color = float3(Red * i.uv.x, Green * i.uv.y, Blue);

    return float4(color, 1);
}
