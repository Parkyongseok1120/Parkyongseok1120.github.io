cbuffer Object : register(b0)
{
    float4x4 World;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
};
// 1. CPU가 보내는 값. 한 번 그리는 동안 모든 픽셀에서 같다
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Show;   // 0 코드에 적은 값, 1 CPU가 보낸 값, 2 꼭짓점에서 온 값, 3 셋을 곱한 색
};

struct VSInput
{
    float3 posOS : POSITION;    // 메시에 저장된 값을 넣어 달라는 표시
    float2 uv    : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float2 uv    : TEXCOORD0;   // 픽셀 셰이더에 넘길 값
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    return o;
}

// 2. 꼭짓점에서 온 값은 i로 들어온다. 픽셀마다 다르다
float4 PSMain(VSOutput i) : SV_Target
{
    float  fromMesh = i.uv.x;
    float3 fromCPU  = BaseColor;
    float  inCode   = 0.8;        // 3. 코드에 적은 값. 바꾸려면 다시 컴파일한다

    float3 color = fromCPU * fromMesh * inCode;
    if (Show < 2.5) color = float3(fromMesh, fromMesh, fromMesh);
    if (Show < 1.5) color = fromCPU;
    if (Show < 0.5) color = float3(inCode, inCode, inCode);

    return float4(color, 1);
}
