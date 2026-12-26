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
    float3 LightDir;   // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 ColorA;
    float  TileSize;   // 타일 한 칸의 월드 길이
    float3 ColorB;
    float  UseWorld;   // 1이면 월드 위치, 0이면 메시의 UV
};

struct VSInput
{
    float3 posOS    : POSITION;
    float3 normalOS : NORMAL;
    float2 uv       : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS    : SV_Position;
    float3 normalWS : TEXCOORD0;
    float3 posWS    : TEXCOORD1;
    float2 uv       : TEXCOORD2;
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 p   = mul(World, float4(v.posOS, 1));
    o.posCS    = mul(Proj, mul(View, p));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    o.posWS    = p.xyz;
    o.uv       = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);

    // 1. 면이 바라보는 축을 뺀 나머지 두 축을 고른다
    float3 a = abs(N);
    float2 q = i.posWS.xz;
    if (a.x > a.y) q = i.posWS.yz;
    if (a.z > max(a.x, a.y)) q = i.posWS.xy;

    // 2. 타일 크기로 나눈다. 메시의 길이는 원래 2이다
    float2 t = lerp(i.uv * 2, q, UseWorld) / TileSize;

    // 3. 칸 번호로 두 색을 번갈아 칠하고 줄눈을 긋는다
    float2 cell  = floor(t);
    float2 f     = frac(t);
    float  odd   = frac((cell.x + cell.y) * 0.5) * 2;
    float  joint = step(0.04, min(min(f.x, f.y), min(1 - f.x, 1 - f.y)));

    float  light = saturate(dot(N, LightDir));
    float3 color = lerp(ColorA, ColorB, odd) * lerp(0.35, 1, joint);
    return float4(color * (0.5 + 0.5 * light), 1);
}
