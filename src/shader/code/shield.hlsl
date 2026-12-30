cbuffer Object : register(b0)
{
    float4x4 World;
    float4x4 NormalMatrix;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
    float3   CameraPos;
    float    Time;
};
cbuffer Material : register(b2)
{
    float3 ShieldColor;
    float  RimPower;          // 클수록 테두리가 얇아진다
    float  PatternStrength;   // 무늬의 세기
    float  NoiseScale;        // 클수록 무늬가 잘다
    float  Speed;             // 무늬가 올라가는 빠르기
};
cbuffer Hit : register(b3)
{
    float3 HitPos;            // 맞은 자리. 물체 기준
    float  HitSpread;         // 물결이 퍼진 정도. 0이면 막 맞았고 1이면 끝났다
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
    float3 posWS    : TEXCOORD1;
    float3 posOS    : TEXCOORD2;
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
    float4 p   = mul(World, float4(v.posOS, 1));
    o.posCS    = mul(Proj, mul(View, p));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    o.posWS    = p.xyz;
    o.posOS    = v.posOS;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);
    float3 V = normalize(CameraPos - i.posWS);

    // 1. 가운데는 비우고 가장자리만 채운다. 뒷면은 dot이 음수라서 abs로 부호를 뗀다
    float rim = pow(saturate(1 - abs(dot(N, V))), RimPower);

    // 2. 노이즈가 0.5인 곳을 이어 가는 줄로 만들고, 시간에 맞춰 위로 옮긴다
    float3 p = i.posOS * NoiseScale + 10;
    p.z -= Time * Speed;
    float vein = pow(1 - abs(Noise(p) * 2 - 1), 8) * PatternStrength;

    // 3. 맞은 자리에서 퍼지는 고리
    float away = abs(length(i.posOS - HitPos) - HitSpread * 2);
    float ring = (1 - smoothstep(0, 0.18, away)) * (1 - HitSpread);

    float  glow  = saturate(rim + vein + ring);
    float3 color = lerp(ShieldColor, 1, glow * 0.4);
    return float4(color, glow);
}
