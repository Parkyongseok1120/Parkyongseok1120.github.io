#version 300 es
// 픽셀 셰이더. '로컬 위치' 그림은 ShowWorld에 0을 넣은 것이다.
precision highp float;
uniform float ShowWorld;

in vec3 localPos;  // HLSL의 i.posOS
in vec3 posWS;
out vec4 result;

void main()
{
    vec3 where = mix(localPos, posWS, ShowWorld);

    vec3 color = clamp(where * 0.5 + 0.5, 0.0, 1.0);

    result = vec4(color, 1.0);
}
