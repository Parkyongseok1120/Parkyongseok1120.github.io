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
    float RedFrom;     // 빨강에 넣을 값의 번호
    float GreenFrom;   // 초록에 넣을 값의 번호
    float BlueFrom;    // 파랑에 넣을 값의 번호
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

// 번호에 맞는 값을 고른다. 단추로 바꿔 보려고 만든 함수이다
float Choose(float from, float2 uv)
{
    if (from < 0.5) return 0;
    if (from < 1.5) return 1;
    if (from < 2.5) return uv.x;   // 왼쪽 0, 오른쪽 1
    if (from < 3.5) return uv.y;   // 위 0, 아래 1
    return 1 - uv.x;
}

VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.uv    = v.uv;
    return o;
}

// 픽셀 하나의 색을 돌려준다. 모든 픽셀에서 따로 실행된다
float4 PSMain(VSOutput i) : SV_Target
{
    // 픽셀이 잘 보이게 16 x 9칸으로 키운다. 실제 셰이더에는 없는 줄이다
    float2 count = float2(16, 9);
    float2 uv    = (floor(i.uv * count) + 0.5) / count;

    float red   = Choose(RedFrom, uv);
    float green = Choose(GreenFrom, uv);
    float blue  = Choose(BlueFrom, uv);

    return float4(red, green, blue, 1);
}
