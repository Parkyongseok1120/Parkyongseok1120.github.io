cbuffer Object : register(b0)
{
    float4x4 World;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
    float3   CameraPos;
};
cbuffer Light : register(b2)
{
    float3 LightDir;     // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Amplitude;    // 물결의 높이
    float  Frequency;    // 클수록 물결이 촘촘하다
    float  Speed;        // 물결이 움직이는 빠르기
    float  Time;         // 지난 시간(초)
    float  FixNormal;    // 1이면 노멀을 물결에 맞춰 다시 구한다
};

struct VSInput
{
    float3 posOS : POSITION;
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
    float3 p = mul(World, float4(v.posOS, 1)).xyz;

    // 1. X 위치와 시간으로 높이를 정한다
    float phase = p.x * Frequency - Time * Speed;
    p.z += Amplitude * sin(phase);

    // 2. 높이를 미분한 값이 기울기이고, 기울기로 노멀을 만든다
    float slope = Amplitude * Frequency * cos(phase) * FixNormal;
    o.normalWS  = normalize(float3(-slope, 0, 1));

    o.posWS = p;
    o.posCS = mul(Proj, mul(View, float4(p, 1)));
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);
    float3 V = normalize(CameraPos - i.posWS);
    float3 H = normalize(LightDir + V);

    float light = saturate(dot(N, LightDir));
    float shine = pow(saturate(dot(N, H)), 60);
    return float4(saturate(BaseColor * (0.25 + 0.75 * light) + shine * 0.6), 1);
}
