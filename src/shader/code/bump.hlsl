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
cbuffer Light : register(b2)
{
    float3 LightDir;       // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  BumpStrength;   // 0이면 평평하고 1이면 노멀맵 그대로
    float  FlipGreen;      // 1이면 초록을 뒤집는다
};
Texture2D    NormalTex  : register(t0);   // sRGB를 끄고 읽는다
SamplerState LinearWrap : register(s0);

struct VSInput
{
    float3 posOS     : POSITION;
    float3 normalOS  : NORMAL;
    float2 uv        : TEXCOORD0;
    float3 tangentOS : TANGENT;
};
struct VSOutput
{
    float4 posCS     : SV_Position;
    float3 normalWS  : TEXCOORD0;
    float3 tangentWS : TEXCOORD1;
    float2 uv        : TEXCOORD2;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS     = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS  = mul((float3x3)NormalMatrix, v.normalOS);
    o.tangentWS = mul((float3x3)World, v.tangentOS);
    o.uv        = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 0 ~ 1로 저장된 색을 -1 ~ 1의 방향으로 되돌린다
    float3 bump = NormalTex.Sample(LinearWrap, i.uv).xyz * 2 - 1;
    if (FlipGreen > 0.5) bump.y = -bump.y;
    bump.xy *= BumpStrength;

    // 2. 표면의 가로, 세로, 바깥 방향
    float3 N = normalize(i.normalWS);
    float3 T = normalize(i.tangentWS);
    float3 B = cross(N, T);

    // 3. 세 방향에 하나씩 곱해 더하면 월드 기준의 노멀이 된다
    float3 bumped = normalize(bump.x * T + bump.y * B + bump.z * N);

    float light = saturate(dot(bumped, LightDir));
    return float4(BaseColor * (0.2 + 0.8 * light), 1);
}
