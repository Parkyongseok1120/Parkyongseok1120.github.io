#version 300 es
// 픽셀 셰이더. 그래프는 셰이더가 아니라 자바스크립트로 그린다.
precision highp float;
uniform vec3  ColorA, ColorB;
uniform float Limit, Blend, UseColor;

in vec2 meshUV;
out vec4 result;

void main()
{
    float mask = step(Limit, meshUV.x);

    if (Blend > 0.0)
        mask = smoothstep(Limit - Blend, Limit + Blend, meshUV.x);

    vec3 color = vec3(mask);
    if (UseColor > 0.5)
        color = mix(ColorA, ColorB, mask);

    result = vec4(color, 1.0);
}
