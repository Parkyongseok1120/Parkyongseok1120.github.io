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
    float Radius;
    float InPixel;   // 1이면 픽셀 셰이더에서, 0이면 버텍스 셰이더에서 원을 구한다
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
    float  early : TEXCOORD1;   // 꼭짓점에서 미리 구한 값
};

// 안쪽이면 1, 바깥쪽이면 0
float Circle(float2 uv, float2 center, float radius)
{
    float d = length(uv - center);
    return 1 - smoothstep(radius, radius + 0.005, d);
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    o.early = Circle(v.uv, float2(0.5, 0.5), Radius);   // 꼭짓점의 수만큼 계산한다
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float mask = i.early;                                    // 꼭짓점 사이를 섞은 값
    if (InPixel > 0.5)
        mask = Circle(i.uv, float2(0.5, 0.5), Radius);       // 픽셀의 수만큼 계산한다

    float3 color = lerp(float3(0.14, 0.2, 0.42), float3(1, 0.74, 0.36), mask);
    return float4(color, 1);
}
