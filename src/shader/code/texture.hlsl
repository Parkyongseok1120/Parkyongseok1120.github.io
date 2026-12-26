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
    float2 Tiling;   // 반복하는 횟수
    float2 Offset;   // 읽는 자리를 옮기는 양
    float  ShowUV;   // 1이면 읽는 자리를 색으로 보인다
};
Texture2D    BaseTex    : register(t0);
SamplerState LinearWrap : register(s0);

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
    // 1. 그림의 어디를 읽을지 정한다
    float2 place = i.uv * Tiling + Offset;

    // 2. 그 자리의 색을 읽는다
    float4 color = BaseTex.Sample(LinearWrap, place);

    if (ShowUV > 0.5)
        color = float4(frac(place), 0, 1);

    return color;
}
