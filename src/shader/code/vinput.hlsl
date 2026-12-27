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
    float Show;   // 0 위치, 1 UV, 2 노멀
};

// 1. 메시에서 꼭짓점 하나의 값을 받는다
struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
    float2 uv       : TEXCOORD0;
};
// 2. 픽셀 셰이더에 넘길 값
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 posOS    : TEXCOORD0;
    float3 normalOS : TEXCOORD1;
    float2 uv       : TEXCOORD2;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    // 3. 화면의 어디인지는 꼭 내보내야 한다
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    // 4. 나머지는 픽셀 셰이더에서 쓸 때만 넘긴다
    o.posOS    = v.posOS;
    o.normalOS = v.normalOS;
    o.uv       = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 color = i.posOS * 0.5 + 0.5;      // 위치를 색으로 본다
    if (Show > 0.5)
        color = float3(i.uv, 0);             // UV를 색으로 본다
    if (Show > 1.5)
        color = i.normalOS * 0.5 + 0.5;      // 노멀을 색으로 본다
    return float4(color, 1);
}
