#version 300 es
// 버텍스 셰이더
uniform mat4  World, View, Proj;
uniform float Radius;

layout(location = 0) in vec3 posOS;
layout(location = 2) in vec2 uv;
out vec2  meshUV;  // HLSL의 i.uv
out float early;

float Circle(vec2 uv, vec2 center, float radius)
{
    float d = length(uv - center);
    return 1.0 - smoothstep(radius, radius + 0.005, d);
}

void main()
{
    gl_Position = Proj * (View * (World * vec4(posOS, 1.0)));
    meshUV      = uv;
    early       = Circle(uv, vec2(0.5), Radius);
}
