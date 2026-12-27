#version 300 es
// 픽셀 셰이더. '실제 화면' 단계에서만 실행한다. 앞 단계의 칸은 자바스크립트로 그린다.
precision highp float;

in vec3 mixedColor;
out vec4 result;

void main()
{
    result = vec4(mixedColor, 1.0);
}
