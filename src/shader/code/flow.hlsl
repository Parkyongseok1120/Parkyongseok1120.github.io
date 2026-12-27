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
    float Lean;   // 위쪽 꼭짓점을 옆으로 미는 양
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

// 1. 버텍스 셰이더. 꼭짓점마다 한 번 실행되므로 삼각형 하나면 세 번이다
VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float3 p = v.posOS;
    if (p.z > 0)
        p.y += Lean;

    o.posCS = mul(Proj, mul(View, mul(World, float4(p, 1))));
    o.color = v.vertexColor;
    return o;
}

// 2. 래스터라이저. 코드가 없다. GPU가 삼각형이 덮는 픽셀을 찾고 값을 섞는다

// 3. 픽셀 셰이더. 덮인 픽셀마다 한 번 실행된다
float4 PSMain(VSOutput i) : SV_Target
{
    return float4(i.color, 1);   // 세 꼭짓점의 색이 섞인 값
}
