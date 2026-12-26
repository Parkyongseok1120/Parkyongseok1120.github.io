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
    float3 CornerAmount;   // 빨강, 초록, 파랑 꼭짓점의 색을 쓰는 양
    float  OnlyRed;        // 1이면 빨강만 보인다
};

struct VSInput
{
    float3 posOS       : POSITION;
    float3 vertexColor : COLOR;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float3 color : TEXCOORD0;
};

// 꼭짓점마다 한 번 실행된다. 삼각형 하나면 세 번이다
VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.color = v.vertexColor * CornerAmount;
    return o;
}

// 픽셀마다 한 번 실행된다. i.color는 세 꼭짓점의 색이 섞인 값이다
float4 PSMain(VSOutput i) : SV_Target
{
    float3 color = i.color;
    if (OnlyRed > 0.5)
        color = float3(i.color.x, 0, 0);

    return float4(color, 1);
}
