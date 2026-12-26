#version 300 es
// 유리를 칠하는 픽셀 셰이더. 두 그림은 셰이더가 똑같고 유리를 그리는 순서만 다르다.
precision highp float;
uniform vec3  GlassColor;
uniform float Opacity;

out vec4 result;

void main()
{
    result = vec4(GlassColor, Opacity);
}
