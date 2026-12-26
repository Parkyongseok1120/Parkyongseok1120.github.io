#version 300 es
// 외곽선용 버텍스 셰이더. 물체는 셀 셰이딩 예제의 셰이더로 먼저 그린다.
uniform mat4  World, NormalMatrix, View, Proj;
uniform float Width, KeepWidth, BaseDistance;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 outlineOS;

void main()
{
    vec4 posWS = World * vec4(posOS, 1.0);
    vec3 N     = normalize(mat3(NormalMatrix) * outlineOS);

    float depth = (View * posWS).z;
    float grow  = Width * mix(1.0, depth / BaseDistance, KeepWidth);

    posWS.xyz  += N * grow;
    gl_Position = Proj * (View * posWS);
}
