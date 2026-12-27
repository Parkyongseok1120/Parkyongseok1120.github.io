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
    float Radius;    // 두 원의 반지름
    float Gap;       // 두 원의 중심 사이 거리
    float Combine;   // 0 곱하기, 1 큰 쪽, 2 빼기, 3 두 원을 따로 보기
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

// 안쪽이면 1, 바깥쪽이면 0
float Circle(float2 uv, float2 center, float radius)
{
    float d = length(uv - center);
    return 1 - smoothstep(radius, radius + 0.005, d);
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 원을 두 개 만든다
    float first  = Circle(i.uv, float2(0.5 - Gap * 0.5, 0.5), Radius);
    float second = Circle(i.uv, float2(0.5 + Gap * 0.5, 0.5), Radius);

    // 2. 두 숫자를 계산해 모양을 합친다
    float mask = first * second;              // 둘 다 1인 곳만 1
    if (Combine > 0.5)
        mask = max(first, second);            // 하나라도 1이면 1
    if (Combine > 1.5)
        mask = saturate(first - second);      // 첫 번째에만 있는 곳

    float3 color = float3(mask, mask, mask);
    if (Combine > 2.5)
        color = float3(first, second, 0);

    return float4(color, 1);
}
