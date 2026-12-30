#version 300 es
// 픽셀 셰이더. '노멀로 구한 것' 그림은 UseNormal에 1을 넣어 하이라이트 장의 식(N과 H의 dot)으로 바꾼 것이다.
precision highp float;
uniform vec3  CameraPos, LightDir, BaseColor, ShineColor;
uniform float Sharpness, Shift, StrandCount, GrainTurn, UseNormal;

in vec3 posWS;
in vec3 normalWS;
in vec3 tangentWS;
in vec2 meshUV;
out vec4 result;

float Hash(float x)
{
    return fract(sin(x * 127.1) * 43758.5);
}
float Noise(float x)
{
    return mix(Hash(floor(x)), Hash(floor(x) + 1.0), smoothstep(0.0, 1.0, fract(x)));
}

void main()
{
    vec3 N = normalize(normalWS);
    vec3 V = normalize(CameraPos - posWS);
    vec3 H = normalize(LightDir + V);

    vec3  T    = normalize(mix(tangentWS, cross(N, tangentWS), GrainTurn));
    float lane = mix(meshUV.x, meshUV.y, GrainTurn) * StrandCount;
    float n    = Noise(lane) * 0.6 + Noise(lane * 4.0) * 0.4;

    T = normalize(T + N * (n - 0.5) * Shift);

    float along = dot(T, H);
    float side  = sqrt(max(1.0 - along * along, 0.0));

    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    float shine = pow(UseNormal > 0.5 ? clamp(dot(N, H), 0.0, 1.0) : side, Sharpness) * smoothstep(0.0, 0.3, light);

    vec3 color = BaseColor * (0.3 + 0.7 * light) * (0.7 + 0.6 * n) + ShineColor * shine;
    result = vec4(clamp(color, 0.0, 1.0), 1.0);
}
