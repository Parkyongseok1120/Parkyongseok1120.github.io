cbuffer Object : register(b0)
{
    float4x4 World;   // 로컬에서 월드로
};
cbuffer Camera : register(b1)
{
    float4x4 View;    // 월드에서 뷰로
    float4x4 Proj;    // 뷰에서 클립으로
};
cbuffer Material : register(b3)
{
    float DirW;       // 방향 뒤에 붙일 값. 0이 맞고, 1은 틀린 결과를 보려고 넣는다
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
};
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 normalWS : TEXCOORD0;
};

float3 DirectionToWorld(float3 dirOS)
{
    return mul(World, float4(dirOS, DirW)).xyz;
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 posWS = mul(World, float4(v.posOS, 1));   // 위치라서 1을 붙인다
    float4 posVS = mul(View, posWS);
    o.posCS      = mul(Proj, posVS);                 // w로 나누는 일은 GPU가 한다
    o.normalWS   = DirectionToWorld(v.normalOS);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 면이 바라보는 방향을 색으로 본다
    float3 N = normalize(i.normalWS);
    return float4(N * 0.5 + 0.5, 1);
}
