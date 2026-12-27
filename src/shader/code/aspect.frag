#version 300 es
// 픽셀 셰이더. '그대로' 그림은 FixRatio에 0을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float Radius, Ratio, FixRatio;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec2 p = meshUV - 0.5;

    if (FixRatio > 0.5)
        p.x *= Ratio;

    float d    = length(p);
    float mask = 1.0 - smoothstep(Radius, Radius + 0.005, d);

    vec3 color = mix(vec3(0.14, 0.2, 0.42), vec3(1.0, 0.74, 0.36), mask);
    result = vec4(color, 1.0);
}
