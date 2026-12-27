#version 300 es
// 픽셀 셰이더. 왼쪽의 선과 점은 셰이더가 아니라 자바스크립트로 그린다.
precision highp float;
uniform vec3  LightDir, BaseColor;
uniform float UseLight;

in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 color = BaseColor;

    if (UseLight > 0.5)
        color = BaseColor * (0.2 + 0.8 * clamp(dot(normalize(normalWS), LightDir), 0.0, 1.0));

    result = vec4(color, 1.0);
}
