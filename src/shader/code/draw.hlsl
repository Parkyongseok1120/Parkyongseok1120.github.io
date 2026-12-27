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
    float  UseLight;   // 1이면 빛을 계산한다
    float  Size;       // 물체의 크기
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

// 꼭짓점마다 한 번 실행된다. 꼭짓점이 놓일 자리를 정한다
VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float3 p   = v.posOS * Size;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(p, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

// 픽셀마다 한 번 실행된다. 픽셀의 색을 정한다
float4 PSMain(VSOutput i) : SV_Target
{
    float3 color = BaseColor;

    if (UseLight > 0.5)
        color = BaseColor * (0.2 + 0.8 * saturate(dot(normalize(i.normalWS), LightDir)));

    return float4(color, 1);
}
