#version 300 es
// 픽셀 셰이더. 메시에 저장된 값을 색으로 바꿔 보여 준다.
precision highp float;
uniform float Show;

in vec3 localPos;
in vec3 normalWS;
in vec2 meshUV;
out vec4 result;

void main()
{
    vec3 color = localPos * 0.5 + 0.5;
    if (Show > 0.5) color = vec3(meshUV, 0.0);
    if (Show > 1.5) color = normalWS * 0.5 + 0.5;  // 물체를 돌리지 않아서 normalOS와 같다
    result = vec4(color, 1.0);
}
