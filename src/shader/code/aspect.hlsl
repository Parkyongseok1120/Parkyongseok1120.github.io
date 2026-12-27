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
    float Radius;     // 판의 세로 길이가 1
    float Ratio;      // 가로 ÷ 세로
    float FixRatio;   // 1이면 비율을 맞춘다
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
    // 1. 가운데가 (0, 0)이 되게 옮긴다
    float2 p = i.uv - 0.5;

    // 2. 가로가 길면 가로 값을 그만큼 키운다
    if (FixRatio > 0.5)
        p.x *= Ratio;

    // 3. 거리로 원을 그린다
    float d    = length(p);
    float mask = 1 - smoothstep(Radius, Radius + 0.005, d);

    float3 color = lerp(float3(0.14, 0.2, 0.42), float3(1, 0.74, 0.36), mask);
    return float4(color, 1);
}
