cbuffer Object : register(b0)
{
    float4x4 World;
    float4x4 NormalMatrix;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
    float2   ViewSize;    // 화면의 가로와 세로 픽셀 수
};
cbuffer Light : register(b2)
{
    float3 LightDir;      // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 PaperColor;
    float  Count;         // 길이 1 안에 들어가는 점의 수
    float3 InkColor;
    float  UseScreen;     // 1이면 화면 위치, 0이면 메시의 UV
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
    float2 uv       : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 normalWS : TEXCOORD0;
    float2 uv       : TEXCOORD1;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    o.uv       = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 픽셀 셰이더의 SV_Position에는 화면의 픽셀 자리가 들어온다
    //    가로도 세로의 길이로 나눠야 점이 찌그러지지 않는다
    float2 screenUV = i.posCS.xy / ViewSize.y;

    // 2. 칸으로 나누고, 칸의 가운데를 0으로 옮긴다
    float2 spot = lerp(i.uv, screenUV, UseScreen);
    float2 inCell  = frac(spot * Count) - 0.5;

    // 3. 어두운 곳일수록 점을 크게 찍는다
    float light  = dot(normalize(i.normalWS), LightDir) * 0.5 + 0.5;
    float radius = lerp(0.75, -0.1, light);
    float dotted = 1 - smoothstep(radius - 0.05, radius + 0.05, length(inCell));

    return float4(lerp(PaperColor, InkColor, dotted), 1);
}
