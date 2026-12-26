#version 300 es
precision highp float;
uniform vec3 OutlineColor;
out vec4 result;

void main()
{
    result = vec4(OutlineColor, 1.0);
}
