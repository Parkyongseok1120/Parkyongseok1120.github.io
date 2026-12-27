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
    float Time;        // 지난 시간(초)
    float Speed;       // 흔들리는 빠르기
    float Sway;      // 옆으로 움직이는 거리
    float UseWeight;   // 1이면 끝으로 갈수록 많이 움직인다
    float Spread;      // 자리마다 어긋나는 정도
};

struct VSInput
{
    float3 posOS : POSITION;
    float2 uv    : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS  : SV_Position;
    float  height : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float3 p = v.posOS;
    // 1. 뿌리는 0, 끝은 1
    float height = 1 - v.uv.y;
    // 2. 뿌리는 움직이지 않고 끝으로 갈수록 많이 움직인다
    float weight = UseWeight > 0.5 ? height * height : 1;
    // 3. 자리마다 조금씩 늦게 움직이면 바람이 지나가는 것처럼 보인다
    float side = sin(Time * Speed - p.y * Spread);
    p.y += side * Sway * weight;
    o.posCS  = mul(Proj, mul(View, mul(World, float4(p, 1))));
    o.height = height;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 뿌리는 어둡고 끝은 밝은 풀색
    float3 color = lerp(float3(0.06, 0.2, 0.1), float3(0.62, 0.85, 0.35), i.height);
    return float4(color, 1);
}
