#version 300 es
// 픽셀 셰이더. 픽셀마다 한 번 실행된다.
precision highp float;
uniform float RedFrom, GreenFrom, BlueFrom;

in vec2 meshUV;
out vec4 result;

float Choose(float from, vec2 uv)
{
    if (from < 0.5) return 0.0;
    if (from < 1.5) return 1.0;
    if (from < 2.5) return uv.x;
    if (from < 3.5) return uv.y;
    return 1.0 - uv.x;
}

void main()
{
    vec2 count = vec2(16.0, 9.0);
    vec2 uv    = (floor(meshUV * count) + 0.5) / count;

    float red   = Choose(RedFrom, uv);
    float green = Choose(GreenFrom, uv);
    float blue  = Choose(BlueFrom, uv);

    result = vec4(red, green, blue, 1.0);
}
