#version 300 es
// 픽셀 셰이더. '원래 화면' 그림은 Gray와 EdgeStrength에 0을 넣은 것이다.
precision highp float;
uniform vec3  BorderColor;
uniform float Gray, BorderStart, BorderStrength;
uniform sampler2D SceneTex;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec3 color = texture(SceneTex, meshUV).rgb;

    float brightness = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(color, vec3(brightness), Gray);

    float away = length(meshUV - 0.5);
    float border = smoothstep(BorderStart, BorderStart + 0.35, away) * BorderStrength;
    color = mix(color, BorderColor, border);

    result = vec4(color, 1.0);
}
