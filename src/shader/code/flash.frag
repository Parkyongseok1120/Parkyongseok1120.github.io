#version 300 es
// 픽셀 셰이더. '맞지 않음' 그림은 Strength에 0을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform vec3  LightDir, BaseColor, FlashColor;
uniform float HitTime, Duration, Strength;

in vec3 normalWS;
out vec4 result;

void main()
{
    vec3  N     = normalize(normalWS);
    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    vec3  color = BaseColor * mix(0.35, 1.0, light);

    float flash = clamp(1.0 - HitTime / Duration, 0.0, 1.0) * Strength;

    color = mix(color, FlashColor, flash);

    result = vec4(color, 1.0);
}
