#version 300 es
// 버텍스 셰이더. 노멀과 탄젠트를 월드 기준으로 옮겨 넘긴다.
uniform mat4 World, NormalMatrix, View, Proj;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
layout(location = 2) in vec2 uv;
layout(location = 3) in vec3 tangentOS;
out vec3 normalWS;
out vec3 tangentWS;
out vec2 meshUV;    // HLSL의 i.uv

void main()
{
    gl_Position = Proj * (View * (World * vec4(posOS, 1.0)));
    normalWS    = mat3(NormalMatrix) * normalOS;
    tangentWS   = mat3(World) * tangentOS;
    meshUV      = uv;
}
