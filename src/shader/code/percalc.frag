#version 300 es
// 픽셀 셰이더. '버텍스에서' 그림은 InPixel에 0을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float Radius, InPixel;

in vec2  meshUV;
in float early;
out vec4 result;

float Circle(vec2 uv, vec2 center, float radius)
{
    float d = length(uv - center);
    return 1.0 - smoothstep(radius, radius + 0.005, d);
}

void main()
{
    float mask = early;
    if (InPixel > 0.5)
        mask = Circle(meshUV, vec2(0.5), Radius);

    vec3 color = mix(vec3(0.14, 0.2, 0.42), vec3(1.0, 0.74, 0.36), mask);
    result = vec4(color, 1.0);
}
