cbuffer Object : register(b0)
{
    float4x4 World;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
    float    Time;
};
cbuffer Material : register(b2)
{
    float3 DarkColor;      // 가장 차가운 곳
    float  Warp;           // 자리를 휘는 양
    float3 HotColor;
    float  NoiseScale;     // 클수록 잘게 휜다
    float3 BrightColor;    // 가장 뜨거운 곳
    float  Speed;          // 노이즈가 올라가는 빠르기
    float  KeepRoot;       // 1이면 아래쪽은 휘지 않는다
    float  UseLava;        // 0이면 불꽃, 1이면 용암
};

struct VSInput
{
    float3 posOS : POSITION;
    float2 uv    : TEXCOORD0;
};
struct VSOutput
{
    float4 posCS : SV_Position;
    float2 uv    : TEXCOORD0;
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

// 아래가 둥글고 위가 뾰족한 모양. 한가운데가 가장 뜨겁다
float Flame(float2 place)
{
    float height = saturate(1 - place.y);
    float width  = 0.36 * sqrt(saturate(height * 4)) * (1 - height);
    return saturate(1 - abs(place.x - 0.5) / max(width, 0.001)) * (1 - height * height);
}
// 식은 바위 사이로 이어진 틈. 틈이 가장 뜨겁다
float Lava(float2 place)
{
    float crack = 1 - abs(Noise(float3(place * 6, 1)) * 2 - 1);
    return pow(crack, 4);
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 노이즈 두 개로 가로와 세로로 휠 양을 정한다. 시간을 더해서 노이즈가 위로 올라간다
    float3 p    = float3(i.uv * NoiseScale, 0);
    p.y += Time * Speed;
    float2 bend = float2(Noise(p), Noise(p + 7)) - 0.5;

    // 2. 모양을 읽는 자리를 옮긴다. 불꽃은 위로 갈수록 많이 옮긴다
    float2 place = i.uv + bend * Warp * lerp(1, 1 - i.uv.y, KeepRoot);

    // 3. 옮긴 자리가 얼마나 뜨거운지
    float heat = UseLava > 0.5 ? Lava(place) : Flame(place);

    // 4. 뜨거운 정도를 색으로 바꾼다
    float3 color = lerp(DarkColor, HotColor, smoothstep(0, 0.5, heat));
    color        = lerp(color, BrightColor, smoothstep(0.5, 1, heat));

    // 용암은 모두 칠하고, 불꽃은 차가운 곳을 비운다
    float alpha = max(UseLava, smoothstep(0, 0.2, heat));
    return float4(color, alpha);
}
