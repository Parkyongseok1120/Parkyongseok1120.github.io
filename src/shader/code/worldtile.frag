#version 300 es
// 픽셀 셰이더. 'UV 타일' 그림은 UseWorld에 0을 넣은 것이다.
precision highp float;
uniform vec3  LightDir, ColorA, ColorB;
uniform float TileSize, UseWorld;

in vec3 posWS;
in vec3 normalWS;
in vec2 meshUV;
out vec4 result;

void main()
{
    vec3 N = normalize(normalWS);

    vec3 a = abs(N);
    vec2 q = posWS.xz;
    if (a.x > a.y) q = posWS.yz;
    if (a.z > max(a.x, a.y)) q = posWS.xy;

    vec2 t = mix(meshUV * 2.0, q, UseWorld) / TileSize;

    vec2  cell  = floor(t);
    vec2  f     = fract(t);
    float odd   = fract((cell.x + cell.y) * 0.5) * 2.0;
    float joint = step(0.04, min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y)));

    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    vec3  color = mix(ColorA, ColorB, odd) * mix(0.35, 1.0, joint);
    result = vec4(color * (0.5 + 0.5 * light), 1.0);
}
