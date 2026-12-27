#version 300 es
// 버텍스 셰이더. 꼭짓점마다 한 번 실행된다.
uniform mat4  World, NormalMatrix, View, Proj;
uniform float Size;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 normalWS;

void main()
{
    vec3 p      = posOS * Size;
    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    normalWS    = mat3(NormalMatrix) * normalOS;
}
