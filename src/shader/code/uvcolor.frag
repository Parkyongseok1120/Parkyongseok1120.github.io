#version 300 es
// 픽셀 셰이더. '색 하나' 그림은 UseUV에 0을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float Red, Green, Blue, UseUV;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec3 color = vec3(Red, Green, Blue);

    if (UseUV > 0.5)
        color = vec3(Red * meshUV.x, Green * meshUV.y, Blue);

    result = vec4(color, 1.0);
}
