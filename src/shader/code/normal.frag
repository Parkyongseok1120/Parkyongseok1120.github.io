#version 300 es
// 픽셀 셰이더
precision highp float;

in vec3 normalWS;
out vec4 color;

void main()
{
    vec3 N = normalize(normalWS);
    color = vec4(N * 0.5 + 0.5, 1.0);
}
