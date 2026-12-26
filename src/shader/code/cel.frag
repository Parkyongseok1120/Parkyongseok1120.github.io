#version 300 es
// 픽셀 셰이더. '부드러운 밝기' 그림은 Steps에 256을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform vec3  CameraPos, LightDir, BaseColor, ShadowColor;
uniform float Steps, Softness, HighlightSize;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 N = normalize(normalWS);

    float light = dot(N, LightDir) * 0.5 + 0.5;

    float x    = light * Steps;
    float band = floor(x) + smoothstep(1.0 - Softness, 1.0, fract(x));
    band = min(band, Steps - 1.0) / (Steps - 1.0);

    vec3 color = mix(ShadowColor, BaseColor, band);

    vec3 V = normalize(CameraPos - posWS);
    vec3 H = normalize(LightDir + V);
    color += step(1.0 - HighlightSize, dot(N, H)) * step(0.0001, HighlightSize) * 0.4;

    result = vec4(clamp(color, 0.0, 1.0), 1.0);
}
