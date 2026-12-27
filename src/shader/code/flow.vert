#version 300 es
// 버텍스 셰이더. 꼭짓점마다 한 번 실행된다.
uniform mat4  World, View, Proj;
uniform float Lean;

layout(location = 0) in vec3 posOS;
layout(location = 1) in vec3 vertexColor;
out vec3 mixedColor;  // HLSL의 o.color, i.color

void main()
{
    vec3 p = posOS;
    if (p.z > 0.0)
        p.y += Lean;

    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    mixedColor  = vertexColor;
}
