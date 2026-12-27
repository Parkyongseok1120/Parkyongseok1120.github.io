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
    float  Ambient;    // 빛을 받지 않는 곳의 밝기
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
};
struct VSOutput
{
    float4 posCS    : SV_Position;   // GPU가 이 값으로 앞뒤와 화면 밖을 가린다
    float3 normalWS : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

// 버리는 일은 렌더 상태로 정한다
//   CullMode = Back 이면 뒷면을 버린다
//   CullMode = None 이면 양면을 모두 그린다
float4 PSMain(VSOutput i, bool front : SV_IsFrontFace) : SV_Target
{
    float3 N = normalize(i.normalWS);

    // 양면으로 그릴 때는 뒷면의 노멀을 뒤집어야 빛이 맞다
    if (!front) N = -N;

    float light = saturate(dot(N, LightDir));
    return float4(BaseColor * lerp(Ambient, 1, light), 1);
}
