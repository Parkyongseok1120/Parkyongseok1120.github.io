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
    float  Amplitude;
    float  Frequency;
    float  Speed;
    float  Time;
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

// 꼭짓점 하나를 옮긴 자리를 돌려준다
float3 Move(VSInput v)
{
    // >>> 여기에 쓰기
    float3 p = v.posOS;
    float wave = sin(v.uv.x * Frequency + Time * Speed);
    p.x += wave * Amplitude * v.uv.x;
    return p;
    // <<<
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(Move(v), 1))));
    o.uv    = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float mask = step(0.5, frac(i.uv.y * 2.5));
    float3 color = lerp(float3(0.92, 0.35, 0.3), float3(0.96, 0.94, 0.88), mask);
    return float4(color, 1);
}
