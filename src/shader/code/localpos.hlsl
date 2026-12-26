cbuffer Object : register(b0)
{
    float4x4 World;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
};
cbuffer Material : register(b3)
{
    float ShowWorld;   // 1이면 월드 위치, 0이면 로컬 위치
};

struct VSInput
{
    float3 posOS : POSITION;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float3 posOS : TEXCOORD0;
    float3 posWS : TEXCOORD1;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 p = mul(World, float4(v.posOS, 1));   // 위치라서 1을 넣는다
    o.posCS  = mul(Proj, mul(View, p));
    o.posOS  = v.posOS;
    o.posWS  = p.xyz;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 where = lerp(i.posOS, i.posWS, ShowWorld);

    // -1 ~ 1을 0 ~ 1로 바꿔 색으로 보인다
    float3 color = saturate(where * 0.5 + 0.5);

    return float4(color, 1);
}
