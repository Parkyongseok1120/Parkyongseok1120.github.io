cbuffer Object : register(b0)
{
    float4x4 World;
};
cbuffer Camera : register(b1)
{
    float4x4 View;
    float4x4 Proj;
};
cbuffer Material : register(b3)
{
    float Times;    // 곱할 값
    float Plus;     // 더할 값
    float Invert;   // 1이면 뒤집는다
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

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    return o;
}

float4 PSMain(VSOutput i) : SV_Target
{
    // 1. 왼쪽 0, 오른쪽 1인 값에서 시작한다
    float x = i.uv.x;

    // 위쪽 절반은 비교하려고 원래 값을 그대로 둔다
    if (i.uv.y > 0.5)
    {
        // 2. 곱하고 더한다
        x = x * Times + Plus;

        // 3. 1에서 빼면 밝고 어두운 곳이 뒤집힌다
        if (Invert > 0.5)
            x = 1 - x;
    }

    // 4. 화면은 0보다 어둡거나 1보다 밝게 보여 줄 수 없다
    x = saturate(x);

    return float4(x, x, x, 1);
}
