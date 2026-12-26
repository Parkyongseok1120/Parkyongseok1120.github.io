#version 300 es
// 버텍스 셰이더. 노멀을 로컬과 월드 두 가지로 넘긴다.
uniform mat4 World, NormalMatrix, View, Proj;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 localNormal;  // HLSL의 i.normalOS
out vec3 normalWS;

void main()
{
    gl_Position = Proj * (View * (World * vec4(posOS, 1.0)));
    localNormal = normalOS;
    normalWS    = mat3(NormalMatrix) * normalOS;
}
