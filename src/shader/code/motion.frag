#version 300 es
// 픽셀 셰이더. 그래프는 셰이더가 아니라 자바스크립트로 그린다.
precision highp float;
uniform float Time, Speed, Motion;

in vec2 meshUV;
out vec4 result;

void main()
{
    float swing = sin(Time * Speed * 6.2832) * 0.5 + 0.5;

    float mask = swing;
    if (Motion > 0.5)
        mask = step(0.5, fract(meshUV.x * 4.0 - Time * Speed));
    if (Motion > 1.5)
        mask = step(length(meshUV - vec2(mix(0.2, 0.8, swing), 0.5)), 0.15);

    vec3 color = mix(vec3(0.14, 0.2, 0.42), vec3(1.0, 0.74, 0.36), mask);
    result = vec4(color, 1.0);
}
