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
    float3 BaseColor;
    float  Angle;        // 돌리는 각도(라디안)
    float  Twist;        // 높이 1마다 더 돌리는 각도(라디안)
    float  TurnNormal;   // 1이면 노멀도 같이 돌린다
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

// Z축을 중심으로 돌린다. 높이는 그대로이고 X와 Y만 바뀐다
float3 Turn(float3 from, float angle)
{
    float cosA = cos(angle);
    float sinA = sin(angle);
    return float3(from.x * cosA - from.y * sinA, from.x * sinA + from.y * cosA, from.z);
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    // 1. 높이마다 다른 각도를 쓰면 비틀린다
    float angle = Angle + v.posOS.z * Twist;
    // 2. 꼭짓점을 돌린다
    float3 p = Turn(v.posOS, angle);
    // 3. 바라보는 방향도 같은 각도로 돌린다
    float3 normal = v.normalOS;
    if (TurnNormal > 0.5)
        normal = Turn(normal, angle);
    o.posCS    = mul(Proj, mul(View, mul(World, float4(p, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, normal);
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float  light = saturate(dot(normalize(i.normalWS), LightDir));
    float3 color = BaseColor * (0.35 + 0.65 * light);
    return float4(color, 1);
}
