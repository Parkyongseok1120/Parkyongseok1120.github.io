#version 300 es
// 버텍스 셰이더. 위치, 노멀, 결의 방향을 월드 기준으로 옮겨 넘긴다.
uniform mat4 World, NormalMatrix, View, Proj;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
layout(location = 2) in vec2 uv;
layout(location = 3) in vec3 tangentOS;
out vec3 posWS;
out vec3 normalWS;
out vec3 tangentWS;
out vec2 meshUV;    // HLSL의 i.uv

void main()
{
    vec4 p      = World * vec4(posOS, 1.0);
    gl_Position = Proj * (View * p);
    posWS       = p.xyz;
    normalWS    = mat3(NormalMatrix) * normalOS;
    tangentWS   = mat3(World) * tangentOS;
    meshUV      = uv;
}
