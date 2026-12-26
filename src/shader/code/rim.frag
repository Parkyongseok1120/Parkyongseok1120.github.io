#version 300 es
// 픽셀 셰이더. '테두리 값' 그림은 BaseColor에 검정, RimColor에 흰색, RimStrength에 1을 넣은 것이다.
precision highp float;
uniform vec3  CameraPos, LightDir, BaseColor, RimColor;
uniform float RimPower, RimStrength, LitSideOnly;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 N = normalize(normalWS);
    vec3 V = normalize(CameraPos - posWS);

    float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), RimPower);

    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    rim *= mix(1.0, light, LitSideOnly);

    vec3 color = BaseColor * (0.25 + 0.75 * light) + RimColor * rim * RimStrength;
    result = vec4(clamp(color, 0.0, 1.0), 1.0);
}
