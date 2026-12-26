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
    float3 LightDir;         // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  SnowLine;         // 노멀의 Z가 이 값을 넘으면 눈이 쌓인다
    float3 SnowColor;
    float  UseWorldNormal;   // 1이면 월드 노멀, 0이면 로컬 노멀
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
};
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 normalOS : TEXCOORD0;
    float3 normalWS : TEXCOORD1;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalOS = v.normalOS;
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);

    // 1. 위쪽을 얼마나 보는지는 노멀의 Z에 있다
    float up = UseWorldNormal > 0.5 ? N.z : normalize(i.normalOS).z;

    // 2. 기준을 넘는 곳에만 눈을 쌓는다
    float snow = smoothstep(SnowLine - 0.08, SnowLine + 0.08, up);

    float  light = saturate(dot(N, LightDir));
    float3 color = lerp(BaseColor, SnowColor, snow) * (0.35 + 0.65 * light);
    return float4(color, 1);
}
