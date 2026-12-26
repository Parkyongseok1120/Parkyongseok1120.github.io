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
    float3 LightDir;        // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Sharpness;       // 클수록 하이라이트가 작고 날카롭다
    float  ShineStrength;   // 하이라이트의 세기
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
    float3 V = normalize(CameraPos - i.posWS);   // 표면에서 카메라로
    float3 H = normalize(LightDir + V);          // 빛과 카메라의 가운데

    float light = saturate(dot(N, LightDir));

    // 노멀이 H와 같은 곳에서 빛이 카메라로 튕긴다
    float shine = pow(saturate(dot(N, H)), Sharpness);
    shine *= step(0.0001, light);                // 빛이 닿지 않는 면에는 없다

    float3 color = BaseColor * (0.15 + 0.85 * light) + shine * ShineStrength;
    return float4(saturate(color), 1);
}
