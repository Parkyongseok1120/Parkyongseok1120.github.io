#version 300 es
// 픽셀 셰이더. '두 원' 그림은 Combine에 3을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float Radius, Gap, Combine;

in vec2 meshUV;
out vec4 result;

float Circle(vec2 uv, vec2 center, float radius)
{
    float d = length(uv - center);
    return 1.0 - smoothstep(radius, radius + 0.005, d);
}

void main()
{
    float first  = Circle(meshUV, vec2(0.5 - Gap * 0.5, 0.5), Radius);
    float second = Circle(meshUV, vec2(0.5 + Gap * 0.5, 0.5), Radius);

    float mask = first * second;
    if (Combine > 0.5)
        mask = max(first, second);
    if (Combine > 1.5)
        mask = clamp(first - second, 0.0, 1.0);

    vec3 color = vec3(mask);
    if (Combine > 2.5)
        color = vec3(first, second, 0.0);

    result = vec4(color, 1.0);
}
