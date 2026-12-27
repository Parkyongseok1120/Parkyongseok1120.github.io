#version 300 es
// 버텍스 셰이더
uniform mat4  World, View, Proj;
uniform float Height, Radius;

layout(location = 0) in vec3 posOS;
out float raised;  // HLSL의 o.lift, i.lift

void main()
{
    vec3 p = posOS;
    float d    = length(p.xy);
    float lift = 1.0 - smoothstep(0.0, Radius, d);
    p.z += Height * lift;
    gl_Position = Proj * (View * (World * vec4(p, 1.0)));
    raised      = lift;
}
