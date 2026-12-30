#version 300 es
// 픽셀 셰이더. '가장자리만' 그림은 PatternStrength에 0, HitSpread에 1을 넣은 것이다.
precision highp float;
uniform vec3  CameraPos, ShieldColor, HitPos;
uniform float RimPower, PatternStrength, NoiseScale, Speed, Time, HitSpread;

in vec3 localPos;
in vec3 posWS;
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
    vec3 N = normalize(normalWS);
    vec3 V = normalize(CameraPos - posWS);

    float rim = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), RimPower);

    vec3 p = localPos * NoiseScale + 10.0;
    p.z -= Time * Speed;
    float vein = pow(1.0 - abs(Noise(p) * 2.0 - 1.0), 8.0) * PatternStrength;

    float away = abs(length(localPos - HitPos) - HitSpread * 2.0);
    float ring = (1.0 - smoothstep(0.0, 0.18, away)) * (1.0 - HitSpread);

    float glow  = clamp(rim + vein + ring, 0.0, 1.0);
    vec3  color = mix(ShieldColor, vec3(1.0), glow * 0.4);
    result = vec4(color, glow);
}
