// 3단계, 표면 정보 모으기. 빛은 계산하지 않고 여러 장에 나누어 적는다.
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
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Roughness;   // 0이면 매끈하고 1이면 거칠다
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
struct GBuffer
{
    float4 color  : SV_Target0;   // 첫 번째 그림
    float4 normal : SV_Target1;   // 두 번째 그림
};

// 1단계와 2단계는 이 함수만 실행한다. 거리는 GPU가 적는다
VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

GBuffer PSMain(VSOutput i)
{
    GBuffer o;
    float3 N = normalize(i.normalWS);
    o.color  = float4(BaseColor, 1);
    o.normal = float4(N * 0.5 + 0.5, Roughness);   // -1 ~ 1을 0 ~ 1로 바꿔 적는다
    return o;
}

// 4단계는 이 그림들을 읽어 빛을 계산하는 다른 셰이더이다
