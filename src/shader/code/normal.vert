#version 300 es
// 버텍스 셰이더. '로컬 노멀' 그림은 NormalMatrix에 단위행렬을 넣어서
// normalOS가 그대로 넘어가게 한다. 나머지는 두 그림이 똑같다.
uniform mat4 World, NormalMatrix, View, Proj;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 normalWS;

void main()
{
    gl_Position = Proj * (View * (World * vec4(posOS, 1.0)));
    normalWS    = mat3(NormalMatrix) * normalOS;
}
