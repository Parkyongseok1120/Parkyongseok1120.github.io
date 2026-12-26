#version 300 es
// 픽셀 셰이더. '빛 없음' 그림은 UseLight에 0을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform vec3  LightDir, BaseColor;
uniform float Ambient, UseLight;

in vec3 normalWS;
out vec4 result;

void main()
{
    if (UseLight < 0.5) {
        result = vec4(BaseColor, 1.0);
        return;
    }

    vec3  N     = normalize(normalWS);
    float light = clamp(dot(N, LightDir), 0.0, 1.0);

    vec3 color = BaseColor * mix(Ambient, 1.0, light);

    result = vec4(color, 1.0);
}
