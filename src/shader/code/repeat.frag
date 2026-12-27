#version 300 es
// 픽셀 셰이더. '칸 안의 자리' 그림은 Pattern에 0을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float Repeat, Pattern;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec2 t      = meshUV * Repeat;
    vec2 cell   = floor(t);
    vec2 inside = fract(t);

    vec3  color = vec3(inside.x, inside.y, 0.0);
    float mask  = step(0.5, inside.x);
    if (Pattern > 1.5)
        mask = fract((cell.x + cell.y) * 0.5) * 2.0;
    if (Pattern > 2.5)
        mask = 1.0 - smoothstep(0.3, 0.32, length(inside - 0.5));

    if (Pattern > 0.5)
        color = vec3(mask);

    result = vec4(color, 1.0);
}
