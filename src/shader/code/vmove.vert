#version 300 es
// 버텍스 셰이더
uniform mat4  World, NormalMatrix, View, Proj;
uniform vec3  Move;
uniform float Size, Squash;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 normalWS;

void main()
{
    vec3 p = posOS;
    p   *= Size;
    p.z *= Squash;
    p   += Move;
    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    normalWS    = mat3(NormalMatrix) * normalOS;
}
