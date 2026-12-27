#version 300 es
// 버텍스 셰이더
uniform mat4 World, View, Proj;
uniform float DirW;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 normalWS;

vec3 DirectionToWorld(vec3 dirOS)
{
    return (World * vec4(dirOS, DirW)).xyz;
}

void main()
{
    vec4 posWS  = World * vec4(posOS, 1.0);
    vec4 posVS  = View * posWS;
    gl_Position = Proj * posVS;
    normalWS    = DirectionToWorld(normalOS);
}
