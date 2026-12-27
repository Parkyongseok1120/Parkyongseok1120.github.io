#version 300 es
// 픽셀 셰이더. 그래프는 셰이더가 아니라 자바스크립트로 그린다.
precision highp float;
uniform vec3  CircleColor, BackColor;
uniform float Radius, Feather, Show;

in vec2 meshUV;
out vec4 result;

void main()
{
    float d = length(meshUV - 0.5);

    float hard = 1.0 - step(Radius, d);

    float mask = 1.0 - smoothstep(Radius, Radius + Feather, d);

    vec3 color = mix(BackColor, CircleColor, mask);

    if (Show < 2.5) color = vec3(mask);
    if (Show < 1.5) color = vec3(hard);
    if (Show < 0.5) color = vec3(d);

    result = vec4(color, 1.0);
}
