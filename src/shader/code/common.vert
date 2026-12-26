#version 300 es
// 여러 예제가 함께 쓰는 버텍스 셰이더. 위치와 노멀을 월드 기준으로 옮겨 넘긴다.
uniform mat4 World, NormalMatrix, View, Proj;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
layout(location = 2) in vec2 uv;
out vec3 localPos;  // HLSL의 i.posOS
out vec3 posWS;
out vec3 normalWS;
out vec2 meshUV;    // HLSL의 i.uv

void main()
{
    vec4 p      = World * vec4(posOS, 1.0);
    gl_Position = Proj * (View * p);
    localPos    = posOS;
    posWS       = p.xyz;
    normalWS    = mat3(NormalMatrix) * normalOS;
    meshUV      = uv;
}
