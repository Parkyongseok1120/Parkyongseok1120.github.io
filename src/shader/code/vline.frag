#version 300 es
// 픽셀 셰이더
precision highp float;
uniform vec3 LightDir, BaseColor;

in vec3  normalWS;
out vec4 result;

void main()
{
    float light = clamp(dot(normalize(normalWS), LightDir), 0.0, 1.0);
    result = vec4(BaseColor * (0.35 + 0.65 * light), 1.0);
}
