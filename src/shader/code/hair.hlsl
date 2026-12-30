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
    float3 LightDir;        // 표면에서 빛으로 가는 방향
};
cbuffer Material : register(b3)
{
    float3 BaseColor;
    float  Sharpness;       // 클수록 띠가 가늘다
    float3 ShineColor;
    float  Shift;           // 결마다 띠를 어긋나게 하는 양
    float  StrandCount;     // 결의 수
    float  GrainTurn;       // 0이면 결이 위아래, 1이면 옆으로 난다
};

struct VSInput
{
    float3 posOS     : POSITION;
    float3 normalOS  : NORMAL;
    float2 uv        : TEXCOORD0;
    float3 tangentOS : TANGENT;     // 결을 따라가는 방향
};
struct VSOutput
{
    float4 posCS     : SV_Position;
    float3 normalWS  : TEXCOORD0;
    float3 tangentWS : TEXCOORD1;
    float3 posWS     : TEXCOORD2;
    float2 uv        : TEXCOORD3;
};

// 번호마다 정해진 0~1 값
float Hash(float x)
{
    return frac(sin(x * 127.1) * 43758.5);
}
// 이웃한 두 번호의 값을 부드럽게 섞은 노이즈
float Noise(float x)
{
    return lerp(Hash(floor(x)), Hash(floor(x) + 1), smoothstep(0, 1, frac(x)));
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    float4 p    = mul(World, float4(v.posOS, 1));
    o.posCS     = mul(Proj, mul(View, p));
    o.normalWS  = mul((float3x3)NormalMatrix, v.normalOS);
    o.tangentWS = mul((float3x3)World, v.tangentOS);
    o.posWS     = p.xyz;
    o.uv        = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    float3 N = normalize(i.normalWS);
    float3 V = normalize(CameraPos - i.posWS);
    float3 H = normalize(LightDir + V);

    // 1. 이 픽셀에서 결이 뻗은 방향과, 몇 번째 결인지
    float3 T    = normalize(lerp(i.tangentWS, cross(N, i.tangentWS), GrainTurn));
    float  lane = lerp(i.uv.x, i.uv.y, GrainTurn) * StrandCount;
    float  n    = Noise(lane) * 0.6 + Noise(lane * 4) * 0.4;

    // 2. 결마다 방향을 노멀 쪽으로 조금씩 기울인다
    T = normalize(T + N * (n - 0.5) * Shift);

    // 3. H가 결과 직각이면 1, 나란하면 0
    float along = dot(T, H);
    float side  = sqrt(saturate(1 - along * along));

    // 4. 여러 번 곱해 띠로 만들고, 빛을 받지 않는 쪽은 지운다
    float light = saturate(dot(N, LightDir));
    float shine = pow(side, Sharpness) * smoothstep(0, 0.3, light);

    float3 color = BaseColor * (0.3 + 0.7 * light) * (0.7 + 0.6 * n) + ShineColor * shine;
    return float4(saturate(color), 1);
}
