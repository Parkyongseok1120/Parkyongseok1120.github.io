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
    float PixelCount;   // 가로와 세로의 칸 수
    float Done;         // 계산을 마친 비율. 0이면 하나도 안 함, 1이면 모두 마침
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
    // 1. 몇 번째 칸인지 구하고, 그 칸의 가운데 자리를 구한다
    float2 cell   = floor(i.uv * PixelCount);
    float2 middle = (cell + 0.5) / PixelCount;

    // 2. 칸 하나에 색 하나를 정한다. 다른 칸의 결과는 쓰지 않는다
    float3 color = float3(middle.x, middle.y, 0.3);

    // 3. 아직 차례가 오지 않은 칸은 어둡게 둔다. 보여 주려고 넣은 줄이다
    float order = (cell.y * PixelCount + cell.x) / (PixelCount * PixelCount);
    if (order >= Done)
        color = float3(0.08, 0.08, 0.1);

    return float4(color, 1);
}
