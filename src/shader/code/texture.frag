#version 300 es
// 픽셀 셰이더. '읽는 자리' 그림은 ShowUV에 1을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform vec2  Tiling, Offset;
uniform float ShowUV;
uniform sampler2D BaseTex;  // 반복해서 읽도록 정해 두었다

in vec2 meshUV;
out vec4 result;

void main()
{
    vec2 place = meshUV * Tiling + Offset;

    vec4 color = texture(BaseTex, place);

    if (ShowUV > 0.5)
        color = vec4(fract(place), 0.0, 1.0);

    result = color;
}
