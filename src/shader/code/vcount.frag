#version 300 es
// 픽셀 셰이더
precision highp float;
in float raised;
out vec4 result;

void main()
{
    result = vec4(mix(vec3(0.14, 0.2, 0.42), vec3(1.0, 0.74, 0.36), raised), 1.0);
}
