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
    float3 BorderColor;
    float  Gray;           // 0이면 원래 색, 1이면 흑백
    float  BorderStart;      // 가운데에서 이만큼 떨어진 곳부터 덮는다
    float  BorderStrength;   // 가장자리를 덮는 세기
};
Texture2D    SceneTex    : register(t0);   // 이미 다 그려진 화면
SamplerState LinearClamp : register(s0);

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
    // 1. 다 그려진 화면에서 같은 자리의 색을 읽는다
    float3 color = SceneTex.Sample(LinearClamp, i.uv).rgb;

    // 2. 밝기만 남긴 색과 섞는다. 눈은 초록을 가장 밝게 느낀다
    float brightness = dot(color, float3(0.299, 0.587, 0.114));
    color = lerp(color, float3(brightness, brightness, brightness), Gray);

    // 3. 화면 가운데에서 먼 곳을 덮는다
    float away = length(i.uv - 0.5);
    float border = smoothstep(BorderStart, BorderStart + 0.35, away) * BorderStrength;
    color = lerp(color, BorderColor, border);

    return float4(color, 1);
}
