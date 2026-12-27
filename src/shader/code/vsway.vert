#version 300 es
// 버텍스 셰이더
uniform mat4  World, View, Proj;
uniform float Time, Speed, Sway, UseWeight, Spread;

layout(location = 0) in vec3 posOS;
layout(location = 2) in vec2 uv;
out float tall;  // HLSL의 o.height, i.height

void main()
{
    vec3 p = posOS;
    float height = 1.0 - uv.y;
    float weight = UseWeight > 0.5 ? height * height : 1.0;
    float side  = sin(Time * Speed - p.y * Spread);
    p.y += side * Sway * weight;
    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    tall        = height;
}
