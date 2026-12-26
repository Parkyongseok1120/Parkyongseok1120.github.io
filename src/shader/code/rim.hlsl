cbuffer Object : register(b0)
{
    float4x4 World;
    float4x4 NormalMatrix;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
    float3   CameraPos;
};
cbuffer Light : register(b2)
{
    float3 LightDir;     // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  RimPower;     // 클수록 테두리가 얇아진다
    float3 RimColor;
    float  RimStrength;  // 테두리의 세기
    float  LitSideOnly;  // 1이면 빛을 받는 쪽에만 넣는다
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
    float3 posWS    : TEXCOORD1;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 p   = mul(World, float4(v.posOS, 1));
    o.posCS    = mul(Proj, mul(View, p));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    o.posWS    = p.xyz;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);
    float3 V = normalize(CameraPos - i.posWS);

    // 카메라를 똑바로 보는 곳은 0, 옆으로 누운 곳은 1
    float rim = pow(1 - saturate(dot(N, V)), RimPower);

    // 빛을 받는 쪽에만 남긴다
    float light = saturate(dot(N, LightDir));
    rim *= lerp(1, light, LitSideOnly);

    float3 color = BaseColor * (0.25 + 0.75 * light) + RimColor * rim * RimStrength;
    return float4(saturate(color), 1);
}
