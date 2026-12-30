#version 300 es
// 픽셀 셰이더. '휘기 전' 그림은 Warp에 0을 넣은 것이다. ShowHeat에 1을 넣으면 heat를 회색으로 칠한다.
precision highp float;
uniform vec3  DarkColor, HotColor, BrightColor;
uniform float Warp, NoiseScale, Speed, KeepRoot, UseLava, Time, ShowHeat;

in vec2 meshUV;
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
float Flame(vec2 place)
{
    float height = clamp(1.0 - place.y, 0.0, 1.0);
    float width  = 0.36 * sqrt(clamp(height * 4.0, 0.0, 1.0)) * (1.0 - height);
    return clamp(1.0 - abs(place.x - 0.5) / max(width, 0.001), 0.0, 1.0) * (1.0 - height * height);
}
float Lava(vec2 place)
{
    float crack = 1.0 - abs(Noise(vec3(place * 6.0, 1.0)) * 2.0 - 1.0);
    return pow(crack, 4.0);
}

void main()
{
    vec3 p = vec3(meshUV * NoiseScale, 0.0);
    p.y += Time * Speed;
    vec2 bend = vec2(Noise(p), Noise(p + 7.0)) - 0.5;

    vec2 place = meshUV + bend * Warp * mix(1.0, 1.0 - meshUV.y, KeepRoot);

    float heat = UseLava > 0.5 ? Lava(place) : Flame(place);
    if (ShowHeat > 0.5) { result = vec4(vec3(heat), 1.0); return; }

    vec3 color = mix(DarkColor, HotColor, smoothstep(0.0, 0.5, heat));
    color      = mix(color, BrightColor, smoothstep(0.5, 1.0, heat));

    float alpha = max(UseLava, smoothstep(0.0, 0.2, heat));
    result = vec4(color, alpha);
}
