#version 300 es
// 픽셀 셰이더. 고른 줄의 결과를 밝기로 내보낸다.
precision highp float;
uniform float Line;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec2 uv = meshUV;

    float x = uv.x;
    if (Line > 1.5) x = 1.0 - uv.y;
    if (Line > 2.5) x = step(0.5, uv.x);
    if (Line > 3.5) x = fract(uv.x * 4.0);
    if (Line > 4.5) x = length(uv - 0.5);
    if (Line > 5.5) x = step(length(uv - 0.5), 0.3);
    if (Line > 6.5) x = step(0.5, uv.x) * step(0.5, uv.y);
    if (Line > 7.5) x = abs(uv.x - 0.5) * 2.0;

    result = vec4(x, x, x, 1.0);
}
