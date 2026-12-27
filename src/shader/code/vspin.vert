#version 300 es
// 버텍스 셰이더. '노멀은 그대로' 그림은 TurnNormal에 0을 넣은 것이다.
uniform mat4  World, NormalMatrix, View, Proj;
uniform float Angle, Twist, TurnNormal;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 normalOS;
out vec3 normalWS;

vec3 Turn(vec3 from, float angle)
{
    float cosA = cos(angle);
    float sinA = sin(angle);
    return vec3(from.x * cosA - from.y * sinA, from.x * sinA + from.y * cosA, from.z);
}

void main()
{
    float angle = Angle + posOS.z * Twist;
    vec3 p = Turn(posOS, angle);
    vec3 normal = normalOS;
    if (TurnNormal > 0.5)
        normal = Turn(normal, angle);
    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    normalWS    = mat3(NormalMatrix) * normal;
}
