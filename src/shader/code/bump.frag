#version 300 es
// 픽셀 셰이더. '노멀맵 없음' 그림은 BumpStrength에 0을 넣은 것이다.
precision highp float;
uniform vec3  LightDir, BaseColor;
uniform float BumpStrength, FlipGreen;
uniform sampler2D NormalTex;

in vec3 normalWS;
in vec3 tangentWS;
in vec2 meshUV;
out vec4 result;

void main()
{
    vec3 bump = texture(NormalTex, meshUV).xyz * 2.0 - 1.0;
    if (FlipGreen > 0.5) bump.y = -bump.y;
    bump.xy *= BumpStrength;

    vec3 N = normalize(normalWS);
    vec3 T = normalize(tangentWS);
    vec3 B = cross(N, T);

    vec3 bumped = normalize(bump.x * T + bump.y * B + bump.z * N);

    float light = clamp(dot(bumped, LightDir), 0.0, 1.0);
    result = vec4(BaseColor * (0.2 + 0.8 * light), 1.0);
}
