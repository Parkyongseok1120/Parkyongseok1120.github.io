#version 300 es
// 픽셀 셰이더. '반사하는 비율' 그림은 ShowAmount에 1을 넣어 amount를 회색으로 칠한 것이다.
precision highp float;
uniform vec3  CameraPos, LightDir, BaseColor, SkyColor, HorizonColor, GroundColor;
uniform float F0, UseFresnel, ShowAmount;

in vec3 posWS;
in vec3 normalWS;
out vec4 result;

vec3 Sky(vec3 dir)
{
    vec3  sky = mix(HorizonColor, SkyColor, clamp(dir.z * 1.5, 0.0, 1.0));
    float sun = smoothstep(0.985, 0.995, dot(dir, LightDir));

    vec2  cell   = floor(dir.xy / max(-dir.z, 0.01));
    float odd    = fract((cell.x + cell.y) * 0.5) * 2.0;
    vec3  ground = GroundColor * (1.0 - 0.5 * odd * clamp(-dir.z * 3.0, 0.0, 1.0));

    return mix(ground, sky, smoothstep(-0.02, 0.02, dir.z)) + sun;
}

void main()
{
    vec3 N = normalize(normalWS);
    vec3 V = normalize(CameraPos - posWS);

    vec3 R          = reflect(-V, N);
    vec3 reflection = Sky(R);

    float fresnel = F0 + (1.0 - F0) * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    float amount  = mix(F0, fresnel, UseFresnel);
    if (ShowAmount > 0.5) { result = vec4(vec3(amount), 1.0); return; }

    float light = clamp(dot(N, LightDir), 0.0, 1.0);
    vec3  color = mix(BaseColor * (0.3 + 0.7 * light), reflection, amount);
    result = vec4(clamp(color, 0.0, 1.0), 1.0);
}
