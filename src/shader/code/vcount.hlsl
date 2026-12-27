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
    float Height;   // 가운데를 올리는 높이
    float Radius;   // 올라가는 곳의 반지름
};

struct VSInput
{
    float3 posOS : POSITION;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float  lift  : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float3 p = v.posOS;
    // 1. 가운데에 가까울수록 1, 반지름을 벗어나면 0
    float d    = length(p.xy);
    float lift = 1 - smoothstep(0, Radius, d);
    // 2. 그만큼 위로 올린다. 있는 꼭짓점만 움직인다
    p.z += Height * lift;
    o.posCS = mul(Proj, mul(View, mul(World, float4(p, 1))));
    o.lift  = lift;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 많이 올라간 곳일수록 밝은 색
    float3 color = lerp(float3(0.14, 0.2, 0.42), float3(1, 0.74, 0.36), i.lift);
    return float4(color, 1);
}
