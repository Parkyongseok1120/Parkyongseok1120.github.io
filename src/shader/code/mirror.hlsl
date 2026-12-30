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
};
cbuffer Light : register(b2)
{
    float3 LightDir;      // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  F0;            // 똑바로 볼 때 반사하는 비율
    float3 SkyColor;
    float  UseFresnel;    // 0이면 어디서나 F0만큼 반사한다
    float3 HorizonColor;
    float3 GroundColor;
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
};

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 p   = mul(World, float4(v.posOS, 1));
    o.posCS    = mul(Proj, mul(View, p));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    o.posWS    = p.xyz;
    return o;
}

// dir 쪽을 볼 때 보이는 풍경의 색. 게임에서는 큐브맵에서 읽는다
float3 Sky(float3 dir)
{
    float3 sky = lerp(HorizonColor, SkyColor, saturate(dir.z * 1.5));
    float  sun = smoothstep(0.985, 0.995, dot(dir, LightDir));

    // 아래쪽은 두 색의 타일이 깔린 바닥
    float2 cell   = floor(dir.xy / max(-dir.z, 0.01));
    float  odd    = frac((cell.x + cell.y) * 0.5) * 2;
    float3 ground = GroundColor * (1 - 0.5 * odd * saturate(-dir.z * 3));

    return lerp(ground, sky, smoothstep(-0.02, 0.02, dir.z)) + sun;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);
    float3 V = normalize(CameraPos - i.posWS);

    // 1. 튕겨 나간 방향의 풍경
    float3 R          = reflect(-V, N);
    float3 reflection = Sky(R);

    // 2. 비스듬히 볼수록 1에 가까워지는 비율
    float fresnel = F0 + (1 - F0) * pow(1 - saturate(dot(N, V)), 5);
    float amount  = lerp(F0, fresnel, UseFresnel);

    // 3. 비율만큼 풍경을 섞는다
    float  light = saturate(dot(N, LightDir));
    float3 color = lerp(BaseColor * (0.3 + 0.7 * light), reflection, amount);
    return float4(saturate(color), 1);
}
