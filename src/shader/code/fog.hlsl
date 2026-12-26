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
    float3 LightDir;    // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  FogStart;    // 안개가 시작되는 거리
    float3 FogColor;
    float  FogEnd;      // 안개로 모두 덮이는 거리
    float  FogTop;      // 안개의 윗면이 있는 월드 높이
    float  UseHeight;   // 1이면 높이, 0이면 거리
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
    // 카메라에서 멀수록 짙어진다
    float viewDistance = length(CameraPos - i.posWS);
    float byDistance   = saturate((viewDistance - FogStart) / max(FogEnd - FogStart, 0.01));

    // 월드에서 낮을수록 짙어진다. 윗면보다 1만큼 아래에서 모두 덮인다
    float byHeight = saturate(FogTop - i.posWS.z);

    float fog = UseHeight > 0.5 ? byHeight : byDistance;

    float  light = saturate(dot(normalize(i.normalWS), LightDir));
    float3 color = BaseColor * (0.3 + 0.7 * light);
    return float4(lerp(color, FogColor, fog), 1);
}
