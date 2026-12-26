// 물체를 그린 다음, 같은 메시를 한 번 더 그리는 외곽선용 셰이더.
// 렌더 상태는 앞면을 그리지 않게(CullMode = Front) 둔다.
cbuffer Object : register(b0)
{
    float4x4 World;
    float4x4 NormalMatrix;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
};
cbuffer Material : register(b3)
{
    float3 OutlineColor;
    float  Width;          // 부풀리는 거리
    float  KeepWidth;      // 1이면 멀어져도 화면에서 같은 두께
    float  BaseDistance;   // Width를 그대로 쓰는 카메라 거리
};

struct VSInput
{
    float3 posOS     : POSITION;
    float3 outlineOS : TEXCOORD1;  // 부풀릴 방향
};

float4 VSMain(VSInput v) : SV_Position
{
    float4 posWS = mul(World, float4(v.posOS, 1));
    float3 N     = normalize(mul((float3x3)NormalMatrix, v.outlineOS));

    // 카메라에서 멀수록 더 부풀려서 원근으로 얇아진 만큼을 채운다
    float depth = mul(View, posWS).z;
    float grow  = Width * lerp(1, depth / BaseDistance, KeepWidth);

    posWS.xyz += N * grow;
    return mul(Proj, mul(View, posWS));
}

float4 PSMain() : SV_Target
{
    return float4(OutlineColor, 1);
}
