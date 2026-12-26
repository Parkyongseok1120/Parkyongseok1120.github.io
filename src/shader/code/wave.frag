#version 300 es
// 픽셀 셰이더
precision highp float;
uniform vec3 CameraPos, LightDir, BaseColor;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 N = normalize(normalWS);
    vec3 V = normalize(CameraPos - posWS);
    vec3 H = normalize(LightDir + V);

    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    float shine = pow(clamp(dot(N, H), 0.0, 1.0), 60.0);
    result = vec4(clamp(BaseColor * (0.25 + 0.75 * light) + shine * 0.6, 0.0, 1.0), 1.0);
}
