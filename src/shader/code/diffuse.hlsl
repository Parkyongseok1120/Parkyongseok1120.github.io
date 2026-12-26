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
    float  Ambient;    // 빛을 받지 않는 곳의 밝기
    float  UseLight;   // 0이면 빛을 계산하지 않는다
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
    if (UseLight < 0.5)
        return float4(BaseColor, 1);

    // 1. 표면이 빛을 얼마나 마주 보는지 구하고, 음수는 0으로 만든다
    float3 N     = normalize(i.normalWS);
    float  light = saturate(dot(N, LightDir));

    // 2. 가장 어두운 곳은 Ambient, 가장 밝은 곳은 1이 되게 맞춘다
    float3 color = BaseColor * lerp(Ambient, 1, light);

    return float4(color, 1);
}
