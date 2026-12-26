#version 300 es
// 픽셀 셰이더. '빨강 값만' 그림은 OnlyRed에 1을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float OnlyRed;

in vec3 mixedColor;
out vec4 result;

void main()
{
    vec3 color = mixedColor;
    if (OnlyRed > 0.5)
        color = vec3(mixedColor.x, 0.0, 0.0);

    result = vec4(color, 1.0);
}
