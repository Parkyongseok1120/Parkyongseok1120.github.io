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
cbuffer Material : register(b2)
{
    float UseView;       // 1이면 카메라 기준, 0이면 월드 기준의 노멀로 읽는다
};
Texture2D    MatcapTex   : register(t0);   // 공 하나를 찍은 그림
SamplerState LinearClamp : register(s0);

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
    float3 N = normalize(i.normalWS);

    // 1. 카메라에서 볼 때 오른쪽(x)과 위(y)로 얼마나 기울었는지
    float3 nVS = mul((float3x3)View, N);

    // 월드 기준에서는 Y가 오른쪽, Z가 위
    float2 lean = lerp(N.yz, nVS.xy, UseView);

    // 2. -1 ~ 1을 그림의 자리 0 ~ 1로 바꾼다. 그림은 아래로 갈수록 v가 커져서 y는 뺀다
    float2 place = float2(0.5 + lean.x * 0.5, 0.5 - lean.y * 0.5);

    // 3. 그 자리의 색이 그대로 결과가 된다
    float3 color = MatcapTex.Sample(LinearClamp, place).rgb;
    return float4(color, 1);
}
