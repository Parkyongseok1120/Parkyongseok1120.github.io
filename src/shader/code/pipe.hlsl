// 1. 드로우콜. CPU가 물체마다 이 값을 바꿔 넣고 그리라는 명령을 보낸다
cbuffer Object : register(b0)
{
    float4x4 World;           // 물체를 놓을 자리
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
    float  Ambient;    // 빛을 받지 않는 곳의 밝기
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

// 2. 버텍스 셰이더. 꼭짓점마다 한 번 실행된다
VSOutput VSMain(VSInput v)
{
    VSOutput o;
    o.posCS    = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));
    o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);
    return o;
}

// 3. 삼각형 버리기. 코드가 없다. GPU가 뒷면과 화면 밖의 삼각형을 버린다
// 4. 래스터라이저. 코드가 없다. GPU가 삼각형이 덮는 칸을 찾는다

// 5. 픽셀 셰이더. 덮인 칸마다 한 번 실행된다
float4 PSMain(VSOutput i) : SV_Target
{
    float3 N     = normalize(i.normalWS);
    float  light = saturate(dot(N, LightDir));
    float3 color = BaseColor * lerp(Ambient, 1, light);
    return float4(color, 1);
}

// 6. 깊이 검사. 코드가 없다. GPU가 거리를 비교해 가까운 것만 남긴다
// 7. 남은 색이 렌더 타깃에 적힌다
