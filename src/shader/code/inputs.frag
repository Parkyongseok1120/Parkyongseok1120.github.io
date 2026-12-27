#version 300 es
// 픽셀 셰이더. '셋을 곱한 색' 그림은 Show에 3을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform vec3  BaseColor;
uniform float Show;

in vec2 meshUV;
out vec4 result;

void main()
{
    float fromMesh = meshUV.x;
    vec3  fromCPU  = BaseColor;
    float inCode   = 0.8;

    vec3 color = fromCPU * fromMesh * inCode;
    if (Show < 2.5) color = vec3(fromMesh);
    if (Show < 1.5) color = fromCPU;
    if (Show < 0.5) color = vec3(inCode);

    result = vec4(color, 1.0);
}
