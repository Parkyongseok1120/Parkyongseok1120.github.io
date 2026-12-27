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
    float  Size;      // 전체 크기
    float3 Move;      // 옮기는 양
    float  Squash;    // 위아래 크기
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
    float3 p = v.posOS;
    // 1. 곱하면 0에서 멀어지거나 가까워진다
    p *= Size;
    // 2. 한 축에만 곱할 수도 있다
    p.z *= Squash;
    // 3. 더하면 모든 꼭짓점이 같은 만큼 옮겨 간다
    p += Move;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(p, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float  light = saturate(dot(normalize(i.normalWS), LightDir));
    float3 color = BaseColor * (0.35 + 0.65 * light);
    return float4(color, 1);
}
