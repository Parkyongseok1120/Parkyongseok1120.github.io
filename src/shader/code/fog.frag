#version 300 es
// 픽셀 셰이더. '높이 안개' 그림은 UseHeight에 1을 넣은 것이다.
precision highp float;
uniform vec3  CameraPos, LightDir, BaseColor, FogColor;
uniform float FogStart, FogEnd, FogTop, UseHeight;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

void main()
{
    float viewDistance = length(CameraPos - posWS);
    float byDistance   = clamp((viewDistance - FogStart) / max(FogEnd - FogStart, 0.01), 0.0, 1.0);

    float byHeight = clamp(FogTop - posWS.z, 0.0, 1.0);

    float fog = UseHeight > 0.5 ? byHeight : byDistance;

    float light = clamp(dot(normalize(normalWS), LightDir), 0.0, 1.0);
    vec3  color = BaseColor * (0.3 + 0.7 * light);
    result = vec4(mix(color, FogColor, fog), 1.0);
}
