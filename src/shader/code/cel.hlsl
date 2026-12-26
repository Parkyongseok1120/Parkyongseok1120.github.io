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
    float3 LightDir;       // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;      // 밝은 쪽 색
    float  Steps;          // 밝기 단계의 수. 2 이상
    float3 ShadowColor;    // 어두운 쪽 색
    float  Softness;       // 단계 사이를 섞는 폭
    float  HighlightSize;  // 하이라이트의 크기. 0이면 없음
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

    // 1. 밝기를 0~1로 구한다
    float light = dot(N, LightDir) * 0.5 + 0.5;

    // 2. 밝기를 몇 단계로 끊는다
    float x    = light * Steps;
    float band = floor(x) + smoothstep(1 - Softness, 1, frac(x));
    band = min(band, Steps - 1) / (Steps - 1);

    // 3. 끊은 밝기로 두 색을 섞는다
    float3 color = lerp(ShadowColor, BaseColor, band);

    // 4. 하이라이트도 경계를 또렷하게 자른다
    float3 V = normalize(CameraPos - i.posWS);
    float3 H = normalize(LightDir + V);
    color += step(1 - HighlightSize, dot(N, H)) * step(0.0001, HighlightSize) * 0.4;

    return float4(saturate(color), 1);
}
