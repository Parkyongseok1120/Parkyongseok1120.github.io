// 단계마다 설명 아래에 보여 주는 코드 한 줄과 읽는 법. 장의 story 와 같은 순서이고, 보여 줄 줄이 없는 단계는 null 이다.
// 첫 칸은 code/<장>.hlsl 에 있는 줄이어야 한다. 줄을 고치면 scripts/check_shader.py 가 알려 준다(띄어쓰기의 개수는 보지 않는다).
export const GUIDE = {
  // ---------- 처음 보기 ----------
  draw: [
    ['float3 posOS : POSITION;', '메시에 저장된 꼭짓점의 위치를 받습니다. 숫자 세 개(X, Y, Z)가 들어옵니다.'],
    ['float4 PSMain(VSOutput i) : SV_Target', '색을 정하는 함수의 첫 줄입니다. i로 값을 받아서 숫자 네 개로 된 색을 내보냅니다.'],
    ['float3 p = v.posOS * Size;', '꼭짓점의 위치에 크기를 곱해서 p에 담습니다.'],
    ['float3 color = BaseColor;', '칠할 색을 BaseColor로 정합니다.'],
    ['float3 BaseColor;', '머티리얼에 넣은 색이 들어오는 자리입니다.'],
    null,
  ],
  pixel: [
    ['return float4(red, green, blue, 1);', '빨강, 초록, 파랑을 묶어서 이 픽셀의 색으로 내보냅니다.'],
    ['return float4(red, green, blue, 1);', '앞에서부터 빨강, 초록, 파랑이고, 마지막 1은 비치지 않는다는 뜻입니다.'],
    ['float2 uv = (floor(i.uv * count) + 0.5) / count;', '이 칸의 자리를 uv에 담습니다. 칸을 크게 보여 주려고 식이 길어졌고, 실제 셰이더에서는 i.uv를 그대로 씁니다.'],
    ['if (from < 2.5) return uv.x;', '가로 자리를 그대로 돌려줍니다. 왼쪽 끝은 0, 오른쪽 끝은 1에 가깝습니다.'],
    ['float4 PSMain(VSOutput i) : SV_Target', '칸마다 이 함수가 한 번씩 실행됩니다. i에는 그 칸의 값만 들어 있습니다.'],
  ],
  uvcolor: [
    ['return float4(color, 1);', '모든 픽셀이 같은 color를 내보내서 판이 한 가지 색이 됩니다.'],
    ['float3 color = float3(Red, Green, Blue);', '막대로 정한 숫자 세 개를 묶어서 색 하나를 만듭니다.'],
    ['color = float3(Red * i.uv.x, Green * i.uv.y, Blue);', '첫 칸이 빨강입니다. 가로 자리를 곱해서 왼쪽은 0, 오른쪽은 Red가 됩니다.'],
    ['color = float3(Red * i.uv.x, Green * i.uv.y, Blue);', '둘째 칸이 초록입니다. 세로 자리를 곱해서 위는 0, 아래는 Green이 됩니다.'],
    ['color = float3(Red * i.uv.x, Green * i.uv.y, Blue);', '같은 줄이 상자의 면마다 실행됩니다. 면마다 uv가 0에서 다시 시작합니다.'],
  ],
  pixelgrid: [
    ['float2 cell = floor(i.uv * PixelCount);', '자리에 칸 수를 곱하고 소수를 버립니다. 남은 정수가 몇 번째 칸인지입니다.'],
    ['float3 color = float3(middle.x, middle.y, 0.3);', '칸 하나의 색을 정합니다. 한 번 실행할 때 색도 하나입니다.'],
    ['float2 middle = (cell + 0.5) / PixelCount;', '칸 번호에 0.5를 더해서 칸의 가운데 자리를 구합니다. 칸마다 다른 숫자가 나옵니다.'],
    ['float2 cell = floor(i.uv * PixelCount);', 'PixelCount가 커지면 칸이 많아지고, 이 줄도 그만큼 여러 번 실행됩니다.'],
  ],
  // ---------- 값과 색 ----------
  inputs: [
    ['float inCode = 0.8;', '숫자를 코드에 바로 적었습니다. 모든 픽셀이 0.8을 씁니다.'],
    ['float3 fromCPU = BaseColor;', 'CPU가 넣어 준 BaseColor를 읽습니다. 모든 픽셀에서 같은 색입니다.'],
    ['float fromMesh = i.uv.x;', 'i로 들어온 값을 읽습니다. 픽셀마다 다른 숫자입니다.'],
    ['float3 color = fromCPU * fromMesh * inCode;', '세 곳에서 온 값을 모두 곱해서 색을 만듭니다.'],
    ['float2 uv : TEXCOORD0;', '콜론 뒤가 이름표입니다. 버텍스 셰이더와 픽셀 셰이더가 같은 이름표를 써야 값이 전달됩니다.'],
  ],
  channel: [
    ['float3 source = float3(i.uv.x, i.uv.y, 1 - i.uv.x);', '숫자 세 개를 묶어서 source라는 색을 만듭니다.'],
    ['color = source.rrr;', 'source에서 r만 꺼내서 세 자리에 똑같이 넣습니다. 세 값이 같으면 회색입니다.'],
    ['color = source.ggg;', '이번에는 g만 꺼냅니다. 점 뒤의 글자만 바꾸었습니다.'],
    ['color = source.bgr;', '파랑, 초록, 빨강 순서로 꺼냅니다. 빨강과 파랑이 자리를 바꿉니다.'],
    ['float3 source = float3(i.uv.x, i.uv.y, 1 - i.uv.x);', 'uv는 자리라서 x, y로 꺼냈습니다. r, g로 적어도 같은 숫자가 나옵니다.'],
  ],
  colormath: [
    ['x = x * Times + Plus;', '곱하기를 먼저 합니다. Times가 2이면 0.3은 0.6이 되고, 0은 그대로 0입니다.'],
    ['x = x * Times + Plus;', '더하기는 뒤에 합니다. Plus가 0.2이면 모든 자리가 0.2만큼 커집니다.'],
    ['x = 1 - x;', '1에서 뺍니다. 0.2는 0.8이 되고, 1은 0이 됩니다.'],
    ['x = saturate(x);', '0보다 작으면 0으로, 1보다 크면 1로 자릅니다.'],
    ['x = x * Times + Plus;', 'Times와 Plus에 0.5를 넣으면 −1은 0, 0은 0.5, 1은 1이 됩니다.'],
  ],
  // ---------- 모양 ----------
  cut: [
    ['float mask = step(Limit, i.uv.x);', '가로 자리가 Limit보다 작으면 0, 아니면 1입니다. 기준을 앞에 적습니다.'],
    ['float mask = step(Limit, i.uv.x);', 'Limit이 0.7이면 가로 자리가 0.7이 넘는 픽셀만 1입니다.'],
    ['mask = smoothstep(Limit - Blend, Limit + Blend, i.uv.x);', '앞 기준보다 작으면 0, 뒤 기준보다 크면 1이고, 그 사이는 부드럽게 커집니다.'],
    ['color = lerp(ColorA, ColorB, mask);', 'mask가 0이면 ColorA, 1이면 ColorB입니다. 0.5이면 절반씩 섞입니다.'],
  ],
  circle: [
    ['float d = length(i.uv - Center);', '이 픽셀의 자리에서 중심을 빼고 길이를 잽니다. d는 중심까지의 거리입니다.'],
    ['float mask = 1 - smoothstep(Radius, Radius + Feather, d);', '거리가 Radius보다 작으면 1입니다. 거리가 멀수록 커지는 값이라 1에서 뺐습니다.'],
    ['float mask = 1 - smoothstep(Radius, Radius + Feather, d);', 'Radius에서 1이던 값이 Radius + Feather에서 0이 됩니다. Feather가 클수록 천천히 줄어듭니다.'],
    ['float3 color = lerp(BackColor, CircleColor, mask);', '바깥쪽은 0이라서 배경색, 안쪽은 1이라서 원의 색이 나옵니다.'],
    ['float d = length(i.uv - Center);', 'Center가 바뀌면 모든 픽셀에서 거리가 다시 정해집니다.'],
  ],
  shape: [
    ['float d = length(i.uv - 0.5);', '한가운데(0.5, 0.5)까지의 거리입니다.'],
    ['float hard = 1 - step(Radius, d);', 'step은 멀면 1이므로 1에서 빼서 가까운 쪽을 1로 만듭니다.'],
    ['float mask = 1 - smoothstep(Radius, Radius + Feather, d);', 'step을 smoothstep으로 바꾸었습니다. 경계에서 1이 0으로 조금씩 줄어듭니다.'],
    ['float3 color = lerp(BackColor, CircleColor, mask);', '숫자 하나로 두 색 가운데 무엇을 칠할지 고릅니다.'],
    ['float mask = 1 - smoothstep(Radius, Radius + Feather, d);', '거리를 재고 자르는 순서만 기억하면 다른 모양도 만들 수 있습니다.'],
  ],
  combine: [
    ['float first = Circle(i.uv, float2(0.5 - Gap * 0.5, 0.5), Radius);', '앞에서 만든 원을 Circle이라는 함수로 묶어 두고 불렀습니다. 안쪽이 1인 숫자가 나옵니다.'],
    ['float mask = first * second;', '두 원에서 모두 1인 곳만 1 × 1 = 1로 남습니다.'],
    ['mask = max(first, second);', '둘 가운데 큰 숫자를 고릅니다. 한쪽만 1이어도 1입니다.'],
    ['mask = saturate(first - second);', '첫 번째 원에서 두 번째 원을 뺍니다. 음수가 된 곳은 0으로 자릅니다.'],
  ],
  aspect: [
    ['float d = length(p);', '가로와 세로를 똑같은 길이로 여기고 거리를 잽니다. 판이 길면 이 거리가 화면과 맞지 않습니다.'],
    ['float2 p = i.uv - 0.5;', '모든 자리에서 0.5를 뺍니다. 가운데가 (0, 0)이 됩니다.'],
    ['p.x *= Ratio;', '가로 값에만 비율을 곱합니다. *=는 곱한 값을 다시 넣는다는 뜻입니다.'],
    ['p.x *= Ratio;', '세로가 길면 Ratio가 1보다 작아서 가로 값이 줄어듭니다.'],
  ],
  repeat: [
    ['float2 inside = frac(t);', '소수만 남깁니다. 1.3도 2.3도 0.3이 되어 칸마다 같은 숫자가 되풀이됩니다.'],
    ['float mask = step(0.5, inside.x);', '칸 안에서 왼쪽 절반은 0, 오른쪽 절반은 1입니다.'],
    ['mask = 1 - smoothstep(0.3, 0.32, length(inside - 0.5));', '칸의 가운데까지 거리를 재서 원을 그립니다. uv 대신 inside를 넣은 것만 다릅니다.'],
    ['mask = frac((cell.x + cell.y) * 0.5) * 2;', '칸 번호를 더한 값이 짝수면 0, 홀수면 1이 됩니다.'],
  ],
  // ---------- 움직임 ----------
  motion: [
    ['float Time;', '지난 시간(초)이 들어오는 자리입니다. 프레임마다 숫자가 조금씩 커집니다.'],
    ['float swing = sin(Time * Speed * 6.2832) * 0.5 + 0.5;', 'sin의 결과 −1~1에 0.5를 곱하고 0.5를 더해서 0~1로 바꿉니다.'],
    ['mask = step(0.5, frac(i.uv.x * 4 - Time * Speed));', '앞에서 만든 줄무늬에서 시간을 뺐습니다. 시간이 흐를수록 무늬가 오른쪽으로 갑니다.'],
    ['mask = step(length(i.uv - float2(lerp(0.2, 0.8, swing), 0.5)), 0.15);', '원의 중심을 가로 0.2와 0.8 사이에서 움직입니다. lerp의 비율이 swing입니다.'],
  ],
  flash: [
    ['color = lerp(color, FlashColor, flash);', '원래 색과 번쩍임 색을 flash만큼 섞습니다.'],
    ['float flash = saturate(1 - HitTime / Duration) * Strength;', '지난 시간을 전체 시간으로 나누면 0에서 1로 커집니다. 1에서 빼면 1에서 0으로 줄어듭니다.'],
    ['float flash = saturate(1 - HitTime / Duration) * Strength;', '시간이 더 지나면 괄호 안이 음수가 되므로 saturate로 0에서 자릅니다.'],
    ['float Duration;', '번쩍임이 이어지는 시간(초)입니다. 머티리얼에서 바꿀 수 있습니다.'],
  ],
  oneline: [
    ['float x = uv.x;', '1번입니다. 가로 자리가 그대로 밝기가 되어 오른쪽으로 갈수록 밝습니다.'],
    ['if (Line > 3.5) x = frac(uv.x * 4);', '4번입니다. 0.2를 넣으면 0.8이 나오고, 0.25를 넣으면 다시 0이 됩니다.'],
    ['if (Line > 5.5) x = step(length(uv - 0.5), 0.3);', '6번입니다. 가운데까지의 거리가 0.3 이하면 1입니다.'],
    ['if (Line > 6.5) x = step(0.5, uv.x) * step(0.5, uv.y);', '7번입니다. 앞은 오른쪽 절반, 뒤는 아래쪽 절반에서 1입니다.'],
  ],
  // ---------- 버텍스 셰이더 ----------
  vinput: [
    ['VSOutput VSMain(VSInput v)', '꼭짓점을 받는 함수의 첫 줄입니다. v에 꼭짓점 하나의 값이 들어 있습니다.'],
    ['float3 posOS : POSITION;', '콜론 뒤의 이름표를 보고 메시의 위치를 넣어 줍니다.'],
    ['o.uv = v.uv;', '받은(v) uv를 그대로 넘깁니다(o). 꼭짓점 사이의 값은 가는 동안 채워집니다.'],
    ['float3 normalOS : NORMAL;', '꼭짓점 하나에 노멀을 하나만 적을 수 있습니다.'],
    ['o.posCS = mul(Proj, mul(View, mul(World, float4(v.posOS, 1))));', '위치에 행렬 세 개를 곱해서 화면의 자리로 바꿉니다. 지금은 이 줄이 하는 일만 알면 됩니다.'],
  ],
  vmove: [
    ['p += Move;', '모든 꼭짓점에 같은 값을 더합니다. +=는 더한 값을 다시 넣는다는 뜻입니다.'],
    ['p *= Size;', '세 숫자에 모두 Size를 곱합니다. 0.5면 중심까지의 거리가 절반이 됩니다.'],
    ['p.z *= Squash;', '점 뒤에 z를 적어서 높이에만 곱합니다.'],
    ['float3 p = v.posOS;', '메시에서 받은 위치를 p에 옮겨 담고, p만 바꿉니다.'],
  ],
  vspin: [
    ['float3 p = Turn(v.posOS, angle);', '위치와 각도를 넣으면 돌아간 자리가 나옵니다.'],
    ['return float3(from.x * cosA - from.y * sinA, from.x * sinA + from.y * cosA, from.z);', '앞의 두 칸이 새 x와 y입니다. 마지막 칸은 높이를 그대로 돌려줍니다.'],
    ['float angle = Angle + v.posOS.z * Twist;', '높이가 1이면 Twist만큼 더 돌고, −1이면 반대로 돕니다.'],
    ['normal = Turn(normal, angle);', '노멀도 같은 함수로 돌립니다. 이 줄을 빼면 왼쪽 그림이 됩니다.'],
  ],
  vcount: [
    ['p.z += Height * lift;', 'lift가 1인 가운데는 Height만큼, 0인 곳은 그대로입니다.'],
    ['float d = length(p.xy);', '가운데까지의 거리입니다. 네 귀퉁이는 거리가 멀어서 lift가 0이 됩니다.'],
    ['float lift = 1 - smoothstep(0, Radius, d);', '꼭짓점이 있는 자리에서만 이 값을 구합니다. 꼭짓점 사이는 삼각형이 곧게 잇습니다.'],
    ['VSOutput VSMain(VSInput v)', '꼭짓점이 2401개면 이 함수도 2401번 실행됩니다.'],
  ],
  vsway: [
    ['p.y += side * Sway * weight;', '−1과 1 사이를 오가는 side에 거리를 곱해서 옆으로 옮깁니다.'],
    ['float height = 1 - v.uv.y;', '뿌리는 uv.y가 1이라서 0이 되고, 끝은 1이 됩니다.'],
    ['float weight = UseWeight > 0.5 ? height * height : 1;', '물음표 앞이 맞으면 높이를 두 번 곱한 값, 아니면 1입니다. 0.5를 두 번 곱하면 0.25입니다.'],
    ['float side = sin(Time * Speed - p.y * Spread);', '자리(p.y)가 클수록 더 많이 빼므로 늦게 움직입니다.'],
  ],
  vline: [
    ['if (Line == 1) p.z += 0.5;', '1번입니다. 높이가 −1이면 −0.5, 1이면 1.5가 됩니다.'],
    ['if (Line == 3) p.z *= 0.3;', '3번입니다. 높이가 1이면 0.3, −1이면 −0.3이 되어 납작해집니다.'],
    ['if (Line == 4) p.y += p.z * 0.5;', '4번입니다. 맨 위는 오른쪽으로 0.5, 맨 아래는 왼쪽으로 0.5만큼 갑니다.'],
    ['if (Line == 5) p.xy *= 0.5 - p.z * 0.5;', '5번입니다. 높이가 1이면 0.5 − 0.5 = 0을 곱하게 됩니다.'],
  ],
  flow: [
    ['o.color = v.vertexColor;', '꼭짓점의 색을 받아서(v) 그대로 넘깁니다(o).'],
    null,
    ['float3 color : TEXCOORD0;', '버텍스 셰이더에서 픽셀 셰이더로 넘기는 값입니다. 가는 동안 GPU가 섞어 줍니다.'],
    ['return float4(i.color, 1);', 'i.color에는 이미 섞인 색이 들어 있습니다. 그대로 내보냅니다.'],
    ['p.y += Lean;', '위쪽 꼭짓점의 자리를 옆으로 밉니다. +=는 더한 값을 다시 넣는다는 뜻입니다.'],
  ],
  vertexcolor: [
    ['o.color = v.vertexColor * CornerAmount;', '꼭짓점의 색에 막대로 정한 양을 곱해서 넘깁니다.'],
    null,
    ['color = float3(i.color.x, 0, 0);', '섞여 들어온 색에서 빨강만 남깁니다.'],
    ['float3 color = i.color;', '이 픽셀에 들어온 색을 읽습니다. 가까운 꼭짓점의 색이 많이 섞여 있습니다.'],
  ],
  percalc: [
    ['o.early = Circle(v.uv, float2(0.5, 0.5), Radius);', '버텍스 셰이더에서 원인지 미리 계산해 둡니다. 꼭짓점의 수만큼 실행됩니다.'],
    ['float mask = i.early;', '꼭짓점에서 구한 값이 섞여서 들어옵니다. 픽셀에서 다시 계산하지 않습니다.'],
    ['o.early = Circle(v.uv, float2(0.5, 0.5), Radius);', '꼭짓점이 원 안에 하나도 없으면 원이 아예 보이지 않습니다.'],
    ['mask = Circle(i.uv, float2(0.5, 0.5), Radius);', '픽셀 셰이더에서 계산하면 꼭짓점의 수와 상관없이 경계가 또렷합니다.'],
  ],
  // ---------- 공간 ----------
  localpos: [
    ['float3 color = saturate(where * 0.5 + 0.5);', '위치는 음수일 수 있어서 0.5를 곱하고 0.5를 더해 색으로 바꿉니다.'],
    ['o.posOS = v.posOS;', '메시에 저장된 위치를 그대로 넘깁니다. 물체를 옮겨도 이 숫자는 같습니다.'],
    ['o.posWS = p.xyz;', '월드에서 잰 위치를 넘깁니다. 물체를 돌리면 이 숫자가 바뀝니다.'],
    ['float4 p = mul(World, float4(v.posOS, 1));', 'mul은 행렬을 곱하는 함수입니다. 로컬 위치를 넣으면 월드 위치가 나옵니다.'],
  ],
  space: [
    ['float3 posOS : POSITION;', '메시에 저장된 로컬 위치가 들어옵니다.'],
    ['float4 posWS = mul(World, float4(v.posOS, 1));', '로컬 위치에 World를 곱해서 월드 위치로 바꿉니다.'],
    ['float4 posVS = mul(View, posWS);', '월드 위치에 View를 곱해서 카메라에서 잰 위치로 바꿉니다.'],
    ['o.posCS = mul(Proj, posVS);', '마지막으로 Proj를 곱합니다. 결과에는 네 번째 숫자 w가 들어 있습니다.'],
    ['o.posCS = mul(Proj, posVS);', 'w로 나누는 줄은 코드에 없습니다. 이 값을 내보내면 GPU가 나눕니다.'],
    ['return mul(World, float4(dirOS, DirW)).xyz;', '방향 뒤에 붙이는 DirW가 0이면 World에 든 이동이 더해지지 않습니다.'],
  ],
  normal: [
    ['float3 normalOS : NORMAL;', '메시에 저장된 노멀이 들어옵니다.'],
    ['o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);', '로컬 노멀에 행렬을 곱해서 월드 노멀로 바꿉니다.'],
    ['float3 N = normalize(i.normalWS);', '빛과 비교하기 전에 길이를 1로 맞춥니다.'],
    ['float4x4 World;', '위치를 옮기는 행렬입니다. 한쪽으로만 늘린 물체의 노멀에는 맞지 않습니다.'],
    ['o.normalWS = mul((float3x3)NormalMatrix, v.normalOS);', 'World 대신 NormalMatrix를 곱합니다. float3x3은 이동을 뺀 부분만 쓴다는 뜻입니다.'],
  ],
  snow: [
    ['float up = UseWorldNormal > 0.5 ? N.z : normalize(i.normalOS).z;', '노멀의 Z만 꺼냅니다. 1에 가까울수록 위를 보는 면입니다.'],
    ['float up = UseWorldNormal > 0.5 ? N.z : normalize(i.normalOS).z;', '물음표 앞이 맞으면 월드 노멀, 아니면 로컬 노멀을 고릅니다.'],
    ['float snow = smoothstep(SnowLine - 0.08, SnowLine + 0.08, up);', 'up이 SnowLine을 넘으면 1에 가까워집니다. 1인 곳에 눈을 칠합니다.'],
    ['float snow = smoothstep(SnowLine - 0.08, SnowLine + 0.08, up);', '기준의 앞뒤로 0.08씩 여유를 두어 경계가 부드럽습니다.'],
  ],
  fog: [
    ['float viewDistance = length(CameraPos - i.posWS);', '카메라의 위치에서 이 픽셀의 위치를 빼고 길이를 잽니다.'],
    ['float byDistance = saturate((viewDistance - FogStart) / max(FogEnd - FogStart, 0.01));', 'FogStart에서 0, FogEnd에서 1이 되게 거리를 바꿉니다. 0.01은 0으로 나누지 않으려고 넣었습니다.'],
    ['float viewDistance = length(CameraPos - i.posWS);', '카메라가 물러나면 CameraPos가 바뀌어 거리가 커집니다.'],
    ['float byHeight = saturate(FogTop - i.posWS.z);', '월드의 높이만 씁니다. 카메라의 위치는 들어가지 않습니다.'],
  ],
  screentone: [
    ['float2 inCell = frac(spot * Count) - 0.5;', '자리에 점의 수를 곱하고 소수만 남깁니다. 앞에서 본 무늬 반복과 같은 방법입니다.'],
    ['float2 screenUV = i.posCS.xy / ViewSize.y;', '화면의 몇 번째 픽셀인지를 세로 픽셀 수로 나눕니다.'],
    ['float2 spot = lerp(i.uv, screenUV, UseScreen);', 'UseScreen이 0이면 메시의 UV, 1이면 화면의 자리를 씁니다.'],
    ['float2 screenUV = i.posCS.xy / ViewSize.y;', '물체의 회전이 들어가지 않는 값이라 점이 제자리에 있습니다.'],
    ['float radius = lerp(0.75, -0.1, light);', '어두우면 반지름이 0.75, 밝으면 −0.1입니다. 음수이면 점이 없습니다.'],
  ],
  // ---------- 빛 ----------
  diffuse: [
    ['return float4(BaseColor, 1);', '빛을 계산하지 않고 정해 둔 색만 내보냅니다.'],
    ['float light = saturate(dot(N, LightDir));', 'dot은 두 방향이 얼마나 비슷한지 숫자로 알려 줍니다. 같으면 1, 직각이면 0입니다.'],
    ['float light = saturate(dot(N, LightDir));', '빛을 등지면 dot이 음수가 됩니다. saturate가 0으로 바꿉니다.'],
    ['float3 color = BaseColor * lerp(Ambient, 1, light);', '빛을 받지 못하면 Ambient, 똑바로 받으면 1을 색에 곱합니다.'],
    ['float3 N = normalize(i.normalWS);', '상자는 한 면의 모든 픽셀에서 N이 같습니다. 그래서 밝기도 같습니다.'],
  ],
  highlight: [
    ['float3 H = normalize(LightDir + V);', '빛으로 가는 방향과 카메라로 가는 방향을 더해서 그 가운데 방향을 구합니다.'],
    ['float shine = pow(saturate(dot(N, H)), Sharpness);', 'pow는 여러 번 곱하는 함수입니다. 0.9도 30번 곱하면 0.04가 됩니다.'],
    ['float3 color = BaseColor * (0.15 + 0.85 * light) + shine * ShineStrength;', '앞쪽은 물체의 색, 더하기 뒤는 하이라이트입니다.'],
    ['float3 V = normalize(CameraPos - i.posWS);', '카메라의 위치에서 표면의 위치를 뺀 방향입니다. 카메라가 움직이면 바뀝니다.'],
    ['shine *= step(0.0001, light);', '빛을 받지 않는 곳은 0을 곱해서 하이라이트를 지웁니다.'],
  ],
  rim: [
    ['float rim = pow(1 - saturate(dot(N, V)), RimPower);', '안쪽의 dot(N, V)부터 봅니다. 카메라를 똑바로 보면 1, 옆으로 누우면 0입니다.'],
    ['float rim = pow(1 - saturate(dot(N, V)), RimPower);', '1에서 빼서 가장자리를 1로 만들고, 여러 번 곱해서 얇게 합니다.'],
    ['float3 color = BaseColor * (0.25 + 0.75 * light) + RimColor * rim * RimStrength;', '물체의 색에 테두리의 색을 더합니다. rim이 0인 안쪽은 달라지지 않습니다.'],
    ['rim *= lerp(1, light, LitSideOnly);', 'LitSideOnly가 1이면 빛의 밝기를 곱합니다. 어두운 쪽의 테두리가 사라집니다.'],
    ['float3 N = normalize(i.normalWS);', '상자는 한 면의 모든 픽셀에서 N이 같아서 테두리가 따로 생기지 않습니다.'],
  ],
  cel: [
    ['float light = dot(N, LightDir) * 0.5 + 0.5;', 'dot의 결과 −1~1을 0~1로 바꿉니다. 0이 가장 어두운 곳입니다.'],
    ['float band = floor(x) + smoothstep(1 - Softness, 1, frac(x));', 'floor가 소수를 버려서 0, 1, 2처럼 끊긴 숫자가 됩니다. 뒷부분은 경계를 다듬는 식입니다.'],
    ['float3 color = lerp(ShadowColor, BaseColor, band);', '끊어 놓은 밝기로 어두운 색과 밝은 색을 섞습니다.'],
    ['float band = floor(x) + smoothstep(1 - Softness, 1, frac(x));', '더하기 뒤가 다음 단계로 넘어가기 직전에만 커져서 경계를 이어 줍니다.'],
    ['color += step(1 - HighlightSize, dot(N, H)) * step(0.0001, HighlightSize) * 0.4;', 'N과 H가 충분히 비슷한 곳에만 0.4를 더해 밝게 합니다.'],
  ],
  // ---------- 텍스처 ----------
  texture: [
    ['float2 place = i.uv * Tiling + Offset;', '그림에서 읽을 자리를 정합니다. Tiling이 1이고 Offset이 0이면 uv와 같습니다.'],
    ['float4 color = BaseTex.Sample(LinearWrap, place);', 'BaseTex라는 그림에서 place 자리의 색을 가져옵니다.'],
    ['float2 place = i.uv * Tiling + Offset;', '곱하면 자리가 빨리 커져서 같은 넓이에 그림이 여러 번 들어갑니다.'],
    ['float2 place = i.uv * Tiling + Offset;', '더하면 모든 픽셀이 조금 옆의 자리를 읽습니다.'],
    ['o.uv = v.uv;', '메시에 저장된 uv를 그대로 넘깁니다. 메시마다 저장된 값이 다릅니다.'],
  ],
  worldtile: [
    ['float2 t = lerp(i.uv * 2, q, UseWorld) / TileSize;', 'UseWorld가 0이면 메시의 UV로 칸을 정합니다.'],
    ['float2 t = lerp(i.uv * 2, q, UseWorld) / TileSize;', 'UseWorld가 1이면 월드 위치인 q를 타일의 크기로 나눕니다.'],
    ['if (a.z > max(a.x, a.y)) q = i.posWS.xy;', '위나 아래를 보는 면이면 X와 Y를 씁니다.'],
    ['float2 cell = floor(t);', '월드의 자리로 정한 칸 번호입니다. 상자가 돌면 같은 표면도 다른 칸에 들어갑니다.'],
  ],
  bump: [
    ['float3 bump = NormalTex.Sample(LinearWrap, i.uv).xyz * 2 - 1;', '그림에서 색을 읽고 2를 곱한 다음 1을 뺍니다. 0~1이 −1~1로 바뀝니다.'],
    ['float light = saturate(dot(bumped, LightDir));', '표면의 노멀 대신 그림에서 읽은 방향을 빛과 비교합니다.'],
    ['float3 bumped = normalize(bump.x * T + bump.y * B + bump.z * N);', '그림의 세 숫자를 표면의 가로, 세로, 바깥 방향에 하나씩 곱해서 더합니다.'],
    ['if (FlipGreen > 0.5) bump.y = -bump.y;', '세로 방향의 부호를 바꿉니다. 음수 표시 하나로 위아래가 뒤집힙니다.'],
    null,
  ],
  // ---------- 그리는 순서 ----------
  outline: [
    ['posWS.xyz += N * grow;', '꼭짓점을 노멀 방향으로 grow만큼 밀어냅니다.'],
    null,
    ['float3 N = normalize(mul((float3x3)NormalMatrix, v.outlineOS));', '밀어낼 방향입니다. 같은 모서리에서 방향이 여러 개면 선이 끊어집니다.'],
    ['float3 outlineOS : TEXCOORD1;', '미리 평균을 내서 메시에 저장해 둔 방향이 들어옵니다.'],
    ['float grow = Width * lerp(1, depth / BaseDistance, KeepWidth);', '거리가 2배면 2배로 밀어냅니다. KeepWidth가 0이면 항상 Width입니다.'],
  ],
  glass: [
    ['return float4(GlassColor, Opacity);', '네 번째 자리에 불투명도를 넣습니다. 섞는 일은 GPU가 합니다.'],
    null,
    null,
    null,
  ],
  // ---------- 화면 효과 ----------
  screenfx: [
    ['float3 color = SceneTex.Sample(LinearClamp, i.uv).rgb;', '그림을 읽는 방법과 같습니다. 그림 대신 다 그려진 화면을 읽습니다.'],
    ['float brightness = dot(color, float3(0.299, 0.587, 0.114));', '빨강, 초록, 파랑에 비율을 곱해서 모두 더합니다. 숫자 하나가 남습니다.'],
    ['float border = smoothstep(BorderStart, BorderStart + 0.35, away) * BorderStrength;', '가운데에서 멀수록 1에 가까워집니다. 앞에서 원을 그린 방법과 같습니다.'],
    ['color = lerp(color, BorderColor, border);', '가장자리에만 BorderColor를 섞습니다.'],
  ],
  // ---------- 이펙트 ----------
  dissolve: [
    ['float n = Noise(p) * 0.7 + Noise(p * 2) * 0.3;', '큰 무늬와 작은 무늬를 섞어서 픽셀의 노이즈 값을 정합니다.'],
    ['clip(n - Amount);', '괄호 안이 음수이면 이 픽셀을 그리지 않습니다. n이 Amount보다 작을 때입니다.'],
    ['float edge = 1 - step(Amount + width, n);', 'n이 Amount보다 조금만 큰 곳에서 1이 됩니다. 곧 사라질 자리입니다.'],
    ['float3 p = i.posOS * NoiseScale + 10;', '위치에 숫자를 곱합니다. 많이 곱할수록 무늬가 잘아집니다.'],
    ['float3 p = i.posOS * NoiseScale + 10;', '로컬 위치를 넣어서 물체를 돌려도 같은 자리에 같은 무늬가 나옵니다.'],
  ],
  wave: [
    ['p.z += Amplitude * sin(phase);', '꼭짓점의 높이에 물결의 높이를 더합니다.'],
    ['float phase = p.x * Frequency - Time * Speed;', '자리에서 시간을 뺍니다. 줄무늬를 흐르게 한 방법과 같습니다.'],
    ['float slope = Amplitude * Frequency * cos(phase) * FixNormal;', 'FixNormal이 0이면 기울기가 0이 되어 노멀이 모두 위를 봅니다.'],
    ['o.normalWS = normalize(float3(-slope, 0, 1));', '기울기로 노멀을 만듭니다. 오르막이면 노멀이 반대쪽으로 눕습니다.'],
  ],
};

/** 시작 화면에 쓰는 묶음의 설명 */
export const ABOUT = {
  '처음 보기': '셰이더가 무엇을 하는지, 픽셀 하나의 색을 어떻게 정하는지 봅니다.',
  '값과 색': '셰이더가 쓰는 숫자가 어디서 오고, 그 숫자로 색을 어떻게 바꾸는지 봅니다.',
  '모양 그리기': '자리를 재고 비교해서 원, 줄무늬, 바둑판을 그립니다.',
  '색 움직이기': '시간을 넣어서 그림을 움직이고, 앞에서 배운 코드를 한 줄씩 다시 읽습니다.',
  '꼭짓점에서 픽셀로': '꼭짓점에 어떤 값이 들어 있고, 그 값이 픽셀까지 어떻게 가는지 봅니다.',
  '꼭짓점 움직이기': '꼭짓점을 옮기고, 돌리고, 흔들어서 물체의 모양을 바꿉니다.',
  '공간': '같은 점을 물체, 월드, 카메라에서 재면 숫자가 어떻게 달라지는지 봅니다.',
  '빛': '표면이 보는 방향과 빛의 방향을 비교해서 밝기를 정합니다.',
  '텍스처': '그림에서 색과 방향을 읽어 표면에 입힙니다.',
  '그리는 순서': '같은 물체를 두 번 그리거나 뒤의 색과 섞습니다.',
  '화면 효과': '다 그려진 화면을 한 번 더 바꿉니다.',
  '이펙트': '물체를 조금씩 지우거나 꼭짓점을 흔듭니다.',
};
