#version 300 es
// 픽셀 셰이더. '거리' 그림은 ShowDistance에 1을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform vec3  CircleColor, BackColor;
uniform vec2  Center;
uniform float Radius, Feather, ShowDistance;

in vec2 meshUV;
out vec4 result;

void main()
{
    float d = length(meshUV - Center);

    float mask = 1.0 - smoothstep(Radius, Radius + Feather, d);

    vec3 color = mix(BackColor, CircleColor, mask);

    if (ShowDistance > 0.5)
        color = vec3(d);

    result = vec4(color, 1.0);
}
