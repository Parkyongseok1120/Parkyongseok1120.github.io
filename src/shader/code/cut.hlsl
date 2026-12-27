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
    float3 ColorA;    // 기준보다 작은 쪽의 색
    float  Limit;     // 나누는 기준
    float3 ColorB;    // 기준보다 큰 쪽의 색
    float  Blend;     // 0이면 바로 나누고, 크면 그만큼 부드럽게 잇는다
    float  UseColor;  // 1이면 두 색으로 칠한다
};

struct VSInput
{
    float3 posOS : POSITION;
    float2 uv    : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float2 uv    : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 기준보다 작으면 0, 크면 1
    float mask = step(Limit, i.uv.x);

    // 2. 폭이 있으면 그 사이를 부드럽게 잇는다
    if (Blend > 0)
        mask = smoothstep(Limit - Blend, Limit + Blend, i.uv.x);

    // 3. 0이면 ColorA, 1이면 ColorB를 고른다
    float3 color = float3(mask, mask, mask);
    if (UseColor > 0.5)
        color = lerp(ColorA, ColorB, mask);

    return float4(color, 1);
}
