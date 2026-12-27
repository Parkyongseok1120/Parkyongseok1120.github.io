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
    float Time;     // 지난 시간(초)
    float Speed;    // 1초에 몇 번 되풀이할지
    float Motion;   // 0 밝아졌다 어두워지기, 1 흐르기, 2 좌우로 오가기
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
    // 1. sin은 -1 ~ 1을 오르내린다. 0 ~ 1로 바꿔서 쓴다
    float swing = sin(Time * Speed * 6.2832) * 0.5 + 0.5;

    // 2. 움직이는 방법을 고른다
    float mask = swing;                                                    // 밝기가 오르내린다
    if (Motion > 0.5)
        mask = step(0.5, frac(i.uv.x * 4 - Time * Speed));                 // 줄무늬가 흐른다
    if (Motion > 1.5)
        mask = step(length(i.uv - float2(lerp(0.2, 0.8, swing), 0.5)), 0.15);   // 원이 오간다

    float3 color = lerp(float3(0.14, 0.2, 0.42), float3(1, 0.74, 0.36), mask);
    return float4(color, 1);
}
