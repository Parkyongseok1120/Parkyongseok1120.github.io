#version 300 es
// 버텍스 셰이더. '원래 모양' 그림은 Line에 0을 넣은 것이다.
uniform mat4  World, NormalMatrix, View, Proj;
uniform float Line;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 normalWS;

void main()
{
    vec3 p = posOS;
    if (Line == 1.0) p.z += 0.5;
    if (Line == 2.0) p *= 0.5;
    if (Line == 3.0) p.z *= 0.3;
    if (Line == 4.0) p.y += p.z * 0.5;
    if (Line == 5.0) p.xy *= 0.5 - p.z * 0.5;
    if (Line == 6.0) p.z = max(p.z, 0.0);
    if (Line == 7.0) p += normalOS * 0.3;
    if (Line == 8.0) p.z += sin(p.y * 6.0) * 0.15;
    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    normalWS    = mat3(NormalMatrix) * normalOS;
}
