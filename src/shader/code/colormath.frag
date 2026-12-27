#version 300 es
// 픽셀 셰이더. 그래프는 셰이더가 아니라 자바스크립트로 그린다.
precision highp float;
uniform float Times, Plus, Invert;

in vec2 meshUV;
out vec4 result;

void main()
{
    float x = meshUV.x;

    if (meshUV.y > 0.5)
    {
        x = x * Times + Plus;

        if (Invert > 0.5)
            x = 1.0 - x;
    }

    x = clamp(x, 0.0, 1.0);

    result = vec4(x, x, x, 1.0);
}
