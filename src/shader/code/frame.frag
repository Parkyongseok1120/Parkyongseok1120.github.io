#version 300 es
// 한 프레임의 단계마다 나오는 값을 칠한다. 실제 엔진은 단계마다 셰이더가 다르고, 여기서는 Stage로 골라 한 파일에 모았다.
// 그림자는 섀도맵 대신 공과 상자의 자리로 바로 구한다. 후처리와 UI는 다 그린 그림 위에서 자바스크립트가 한다.
precision highp float;
uniform vec3  BaseColor, LightDir, CameraPos;
uniform vec4  Ball, Box;
uniform vec2  ViewSize;
uniform float Stage, Roughness, Opacity;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

// p에서 빛으로 가는 길을 공이나 상자가 막으면 0
float Lit(vec3 p)
{
    vec3  m = p - Ball.xyz;
    float b = dot(m, LightDir), h = b * b - dot(m, m) + Ball.w * Ball.w;
    if (h > 0.0 && -b + sqrt(h) > 0.02) return 0.0;

    vec3 k = 1.0 / LightDir, a = (Box.xyz - Box.w - p) * k, c = (Box.xyz + Box.w - p) * k;
    vec3 lo = min(a, c), hi = max(a, c);
    float n = max(max(lo.x, lo.y), lo.z), f = min(min(hi.x, hi.y), hi.z);
    return n < f && f > 0.02 ? 0.0 : 1.0;
}

void main()
{
    vec3 N = normalize(normalWS), V = normalize(CameraPos - posWS);

    if (Stage < 0.5) { result = vec4(vec3(clamp(dot(posWS, LightDir) * 0.24 + 0.55, 0.06, 1.0)), 1.0); return; }
    if (Stage < 1.5) { result = vec4(vec3(clamp(1.0 - (length(CameraPos - posWS) - 3.2) / 5.5, 0.05, 1.0)), 1.0); return; }
    if (Stage < 2.5) {
        float x = gl_FragCoord.x / ViewSize.x * 3.0;
        result = vec4(x < 1.0 ? BaseColor : x < 2.0 ? N * 0.5 + 0.5 : vec3(Roughness), 1.0);
        return;
    }

    float open  = Lit(posWS + N * 0.004);
    float light = max(dot(N, LightDir), 0.0) * open;
    float shine = pow(max(dot(N, normalize(LightDir + V)), 0.0), mix(160.0, 6.0, Roughness)) * (1.0 - Roughness) * open * step(0.0, dot(N, LightDir));
    vec3  color = BaseColor * mix(0.26, 1.0, light) + shine * 0.7;
    result = vec4(color, Opacity);
}
