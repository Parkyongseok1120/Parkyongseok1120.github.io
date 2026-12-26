cbuffer Object : register(b0)
{
    float4x4 World;
    float4x4 NormalMatrix;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
};
cbuffer Light : register(b2)
{
    float3 LightDir;   // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  HitTime;     // 맞은 뒤에 지난 시간(초)
    float3 FlashColor;
    float  Duration;    // 번쩍임이 이어지는 시간(초)
    float  Strength;    // 맞은 순간에 덮는 정도
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
};
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 normalWS : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N     = normalize(i.normalWS);
    float  light = saturate(dot(N, LightDir));
    float3 color = BaseColor * lerp(0.35, 1, light);

    // 1. 맞은 순간에 1, Duration이 지나면 0이 된다
    float flash = saturate(1 - HitTime / Duration) * Strength;

    // 2. 그 비율로 번쩍임 색을 섞는다
    color = lerp(color, FlashColor, flash);

    return float4(color, 1);
}
