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
    float  Line;   // 몇 번째 줄을 볼지. 0이면 원래 모양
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
    if (Line == 1) p.z += 0.5;                    // 1번
    if (Line == 2) p *= 0.5;                      // 2번
    if (Line == 3) p.z *= 0.3;                    // 3번
    if (Line == 4) p.y += p.z * 0.5;              // 4번
    if (Line == 5) p.xy *= 0.5 - p.z * 0.5;       // 5번
    if (Line == 6) p.z = max(p.z, 0);             // 6번
    if (Line == 7) p += v.normalOS * 0.3;         // 7번
    if (Line == 8) p.z += sin(p.y * 6) * 0.15;    // 8번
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
