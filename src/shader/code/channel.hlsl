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
    float Pick;   // 꺼낼 성분. 0 빨강, 1 초록, 2 파랑, 3 순서 바꾸기, 4 꺼내지 않음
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
    // 1. 숫자 세 개를 묶어 색 하나를 만든다
    float3 source = float3(i.uv.x, i.uv.y, 1 - i.uv.x);

    // 2. 점 뒤에 글자를 적어 성분을 꺼낸다. 같은 글자를 세 번 적으면 회색이다
    float3 color = source;
    if (Pick < 0.5)
        color = source.rrr;
    else if (Pick < 1.5)
        color = source.ggg;
    else if (Pick < 2.5)
        color = source.bbb;
    else if (Pick < 3.5)
        color = source.bgr;

    return float4(color, 1);
}
