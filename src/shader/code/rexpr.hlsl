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
    float3 LightDir;
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Strength;
    float  Ambient;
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
    // 한 줄로 쓴 것
    float light = saturate(dot(normalize(i.normalWS), LightDir)) * Strength + Ambient;

    // 이름을 붙여 나눈 것. 결과는 위와 같다
    float3 N      = normalize(i.normalWS);
    float  facing = dot(N, LightDir);
    float  front  = saturate(facing);
    float  same   = front * Strength + Ambient;

    float3 color = BaseColor * light;
    return float4(color, 1);
}
