#version 300 es
// 픽셀 셰이더. '읽는 자리' 그림은 ShowPlace에 1을 넣어 place를 빨강과 초록으로 칠한 것이다.
// 그림 세 장을 단추로 바꿔 보려고 Pick으로 고른다. HLSL에서는 머티리얼에 그림 한 장만 연결한다.
precision highp float;
uniform mat4  View;
uniform float UseView, ShowPlace, Pick;
uniform sampler2D MetalTex, ClayTex, GlazeTex;

in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 N   = normalize(normalWS);
    vec3 nVS = mat3(View) * N;

    vec2 lean  = mix(N.yz, nVS.xy, UseView);
    vec2 place = vec2(0.5 + lean.x * 0.5, 0.5 - lean.y * 0.5);
    if (ShowPlace > 0.5) { result = vec4(place, 0.15, 1.0); return; }

    vec2 at = clamp(place, 0.004, 0.996); // 텍스처가 반복되게 만들어져 있어서 끝에서 반대쪽 색이 섞이지 않게 한다
    vec3 color = Pick < 0.5 ? textureLod(MetalTex, at, 0.0).rgb : Pick < 1.5 ? textureLod(ClayTex, at, 0.0).rgb : textureLod(GlazeTex, at, 0.0).rgb;
    result = vec4(color, 1.0);
}
