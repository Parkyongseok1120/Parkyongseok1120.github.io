#version 300 es
// 픽셀 셰이더. '노이즈 값' 그림은 ShowNoise에 1을 넣어 n을 회색으로 칠한 것이다.
precision highp float;
uniform vec3  LightDir, BaseColor, EdgeColor;
uniform float Amount, EdgeWidth, NoiseScale, ShowNoise;

in vec3 localPos;
in vec3 normalWS;
out vec4 result;

float Hash(vec3 p)
{
    p = fract(p * 0.3183 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float Noise(vec3 p)
{
    vec3 c = floor(p);
    vec3 f = smoothstep(0.0, 1.0, fract(p));
    vec4 a = vec4(Hash(c), Hash(c + vec3(0, 1, 0)), Hash(c + vec3(0, 0, 1)), Hash(c + vec3(0, 1, 1)));
    vec4 b = vec4(Hash(c + vec3(1, 0, 0)), Hash(c + vec3(1, 1, 0)), Hash(c + vec3(1, 0, 1)), Hash(c + vec3(1, 1, 1)));
    vec4 x = mix(a, b, f.x);
    vec2 y = mix(x.xz, x.yw, f.y);
    return mix(y.x, y.y, f.z);
}

void main()
{
    vec3  p = localPos * NoiseScale + 10.0;
    float n = Noise(p) * 0.7 + Noise(p * 2.0) * 0.3;
    if (ShowNoise > 0.5) { result = vec4(vec3(n), 1.0); return; }

    if (n - Amount < 0.0) discard;

    float width = EdgeWidth * clamp(Amount * 10.0, 0.0, 1.0);
    float edge  = 1.0 - step(Amount + width, n);

    float light = clamp(dot(normalize(normalWS), LightDir), 0.0, 1.0);
    vec3  color = mix(BaseColor * (0.35 + 0.65 * light), EdgeColor, edge);
    result = vec4(color, 1.0);
}
