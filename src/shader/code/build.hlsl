cbuffer Object : register(b0)
{
    float4x4 World;
    float4x4 NormalMatrix;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
    float3 CameraPos;
};
cbuffer Material : register(b3)
{
    float3 BackColor;
    float3 RimColor;
    float  RimPower;
    float  Times;
    float  Time;
    float  Speed;
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
};
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 posWS    : TEXCOORD0;
    float3 normalWS : TEXCOORD1;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 p   = mul(World, float4(v.posOS, 1));
    o.posCS    = mul(Proj, mul(View, p));
    o.posWS    = p.xyz;
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N    = normalize(i.normalWS);
    float3 V    = normalize(CameraPos - i.posWS);
    float  rim  = 1 - saturate(dot(N, V));
    rim         = pow(rim, RimPower);
    float  band = step(0.5, frac(i.posWS.z * Times + Time * Speed));
    float  glow = saturate(rim + band * 0.25);
    float3 color = lerp(BackColor, RimColor, glow);
    return float4(color, 1);
}
