#version 300 es
// 픽셀 셰이더. '작은 픽셀' 그림은 PixelCount에 256을 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float PixelCount, Done;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec2 cell   = floor(meshUV * PixelCount);
    vec2 middle = (cell + 0.5) / PixelCount;

    vec3 color = vec3(middle.x, middle.y, 0.3);

    float order = (cell.y * PixelCount + cell.x) / (PixelCount * PixelCount);
    if (order >= Done)
        color = vec3(0.08, 0.08, 0.1);

    result = vec4(color, 1.0);
}
