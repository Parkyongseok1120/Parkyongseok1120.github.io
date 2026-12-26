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
    float3 LightDir;     // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Amount;       // 0이면 온전하고 1이면 모두 사라진다
    float3 EdgeColor;
    float  EdgeWidth;    // 테두리의 폭
    float  NoiseScale;   // 클수록 무늬가 잘다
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
    float3 posOS    : TEXCOORD1;
};

// 칸마다 정해진 0~1 값
float Hash(float3 p)
{
    p = frac(p * 0.3183 + 0.1);
    p *= 17;
    return frac(p.x * p.y * p.z * (p.x + p.y + p.z));
}
// 칸 여덟 개의 값을 부드럽게 섞은 노이즈
float Noise(float3 p)
{
    float3 c = floor(p);
    float3 f = smoothstep(0, 1, frac(p));
    float4 a = float4(Hash(c), Hash(c + float3(0, 1, 0)), Hash(c + float3(0, 0, 1)), Hash(c + float3(0, 1, 1)));
    float4 b = float4(Hash(c + float3(1, 0, 0)), Hash(c + float3(1, 1, 0)), Hash(c + float3(1, 0, 1)), Hash(c + float3(1, 1, 1)));
    float4 x = lerp(a, b, f.x);
    float2 y = lerp(x.xz, x.yw, f.y);
    return lerp(y.x, y.y, f.z);
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    o.posOS    = v.posOS;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 물체 기준 위치로 노이즈를 읽어서 무늬가 물체에 붙어 있다
    float3 p = i.posOS * NoiseScale + 10;
    float  n = Noise(p) * 0.7 + Noise(p * 2) * 0.3;

    // 노이즈 값이 Amount보다 작은 픽셀은 그리지 않는다
    clip(n - Amount);

    // 막 사라지려는 곳에 테두리 색을 넣는다
    float width = EdgeWidth * saturate(Amount * 10);
    float edge  = 1 - step(Amount + width, n);

    float  light = saturate(dot(normalize(i.normalWS), LightDir));
    float3 color = lerp(BaseColor * (0.35 + 0.65 * light), EdgeColor, edge);
    return float4(color, 1);
}
