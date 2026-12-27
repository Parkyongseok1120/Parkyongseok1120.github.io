// 깊이를 밝기로 바꿔 보여 주는 셰이더. 가까우면 밝고 멀면 어둡다.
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
    float Near;   // 흰색으로 칠할 거리
    float Far;    // 검은색으로 칠할 거리
};

struct VSInput
{
    float3 posOS : POSITION;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float  depth : TEXCOORD0;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.depth = o.posCS.w;   // 카메라에서 앞쪽으로 잰 거리
    return o;
}

// 비교는 렌더 상태로 정한다. 셰이더에는 적지 않는다
//   DepthFunc      = Less   적힌 거리보다 가까울 때만 통과
//   DepthWriteMask = All    통과하면 거리도 새로 적기
float4 PSMain(VSOutput i) : SV_Target
{
    float shade = saturate((i.depth - Near) / (Far - Near));
    return float4((1 - shade).xxx, 1);
}
