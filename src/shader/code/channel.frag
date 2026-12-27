#version 300 es
// 픽셀 셰이더. '원래 색' 그림은 Pick에 4를 넣은 것이고 나머지는 두 그림이 똑같다.
precision highp float;
uniform float Pick;

in vec2 meshUV;
out vec4 result;

void main()
{
    vec3 source = vec3(meshUV.x, meshUV.y, 1.0 - meshUV.x);

    vec3 color = source;
    if (Pick < 0.5)
        color = source.rrr;
    else if (Pick < 1.5)
        color = source.ggg;
    else if (Pick < 2.5)
        color = source.bbb;
    else if (Pick < 3.5)
        color = source.bgr;

    result = vec4(color, 1.0);
}
