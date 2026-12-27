#version 300 es
// 픽셀 셰이더
precision highp float;
in float tall;
out vec4 result;

void main()
{
    result = vec4(mix(vec3(0.06, 0.2, 0.1), vec3(0.62, 0.85, 0.35), tall), 1.0);
}
