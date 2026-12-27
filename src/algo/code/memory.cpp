#include <vector>

//<
// 번호로 칸을 읽는다
int Read(const int* Start, int Index)       //@head
{
    // 주소는 Start에서 Index * sizeof(int)바이트 뒤이다
    const int* Slot = Start + Index;        //@addr
    return *Slot;                           //@read
}

// 한 줄로 저장한 지도에서 X, Y에 있는 칸을 읽는다
int ReadTile(const std::vector<int>& Tiles, //@mhead
             int Width, int X, int Y)       //@mhead
{
    const int Index = Y * Width + X;        //@index
    return Tiles[Index];                    //@tile
}
//>
