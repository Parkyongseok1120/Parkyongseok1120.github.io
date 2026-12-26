#version 300 es
// 픽셀 셰이더. '로컬 노멀' 그림은 UseWorldNormal에 0을 넣은 것이다.
precision highp float;
uniform vec3  LightDir, BaseColor, SnowColor;
uniform float SnowLine, UseWorldNormal;

in vec3 localNormal;  // HLSL의 i.normalOS
in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 N = normalize(normalWS);

    float up = UseWorldNormal > 0.5 ? N.z : normalize(localNormal).z;

    float snow = smoothstep(SnowLine - 0.08, SnowLine + 0.08, up);

    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    vec3  color = mix(BaseColor, SnowColor, snow) * (0.35 + 0.65 * light);
    result = vec4(color, 1.0);
}
