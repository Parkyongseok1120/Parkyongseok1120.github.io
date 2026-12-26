cbuffer Object : register(b0)
{
    float4x4 World;         // 물체 기준에서 월드 기준으로
    float4x4 NormalMatrix;  // World의 역행렬을 전치한 것
};
cbuffer Camera : register(b1)
{
    float4x4 View;          // 월드 기준에서 카메라 기준으로
    float4x4 Proj;          // 카메라 기준에서 화면으로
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
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 보간하면서 짧아진 길이를 되돌린다
    float3 N = normalize(i.normalWS);
    // -1~1을 0~1로 바꿔 색으로 본다
    return float4(N * 0.5 + 0.5, 1);
}
