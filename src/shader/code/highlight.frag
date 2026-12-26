#version 300 es
// 픽셀 셰이더. '빛만' 그림은 ShineStrength에 0을 넣은 것이다.
precision highp float;
uniform vec3  CameraPos, LightDir, BaseColor;
uniform float Sharpness, ShineStrength;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

void main()
{
    vec3 N = normalize(normalWS);
    vec3 V = normalize(CameraPos - posWS);
    vec3 H = normalize(LightDir + V);

    float light = clamp(dot(N, LightDir), 0.0, 1.0);

    float shine = pow(clamp(dot(N, H), 0.0, 1.0), Sharpness);
    shine *= step(0.0001, light);

    vec3 color = BaseColor * (0.15 + 0.85 * light) + shine * ShineStrength;
    result = vec4(clamp(color, 0.0, 1.0), 1.0);
}
