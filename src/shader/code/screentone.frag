#version 300 es
// 픽셀 셰이더. '메시의 UV' 그림은 UseScreen에 0을 넣은 것이다.
precision highp float;
uniform vec3  LightDir, PaperColor, InkColor;
uniform vec2  ViewSize;
uniform float Count, UseScreen;

in vec3 normalWS;
in vec2 meshUV;
out vec4 result;

void main()
{
    // GLSL의 화면 좌표는 왼쪽 아래가 0이라서 세로를 뒤집어 HLSL과 맞춘다
    vec2 pixel = vec2(gl_FragCoord.x, ViewSize.y - gl_FragCoord.y);
    vec2 screenUV = pixel / ViewSize.y;

    vec2 spot = mix(meshUV, screenUV, UseScreen);
    vec2 inCell  = fract(spot * Count) - 0.5;

    float light  = dot(normalize(normalWS), LightDir) * 0.5 + 0.5;
    float radius = mix(0.75, -0.1, light);
    float dotted = 1.0 - smoothstep(radius - 0.05, radius + 0.05, length(inCell));

    result = vec4(mix(PaperColor, InkColor, dotted), 1.0);
}
