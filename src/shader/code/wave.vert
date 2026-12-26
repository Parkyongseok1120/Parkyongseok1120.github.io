#version 300 es
// 버텍스 셰이더. '노멀을 그대로 둔 것' 그림은 FixNormal에 0을 넣은 것이다.
uniform mat4  World, View, Proj;
uniform float Amplitude, Frequency, Speed, Time, FixNormal;

layout(location = 0) in vec3 posOS;
out vec3 posWS;
out vec3 normalWS;

void main()
{
    vec3 p = (World * vec4(posOS, 1.0)).xyz;

    float phase = p.x * Frequency - Time * Speed;
    p.z += Amplitude * sin(phase);

    float slope = Amplitude * Frequency * cos(phase) * FixNormal;
    normalWS    = normalize(vec3(-slope, 0.0, 1.0));

    posWS       = p;
    gl_Position = Proj * (View * vec4(p, 1.0));
}
