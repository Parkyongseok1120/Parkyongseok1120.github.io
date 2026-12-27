#include <vector>

//<
// 스택. 맨 뒤에 넣고 맨 뒤에서 꺼낸다
// 꺼내기는 비어 있지 않을 때만 부른다
void Push(std::vector<int>& Stack, int Value)
{
    Stack.push_back(Value);             //@push
}
int Pop(std::vector<int>& Stack)
{
    const int Last = Stack.back();      //@top
    Stack.pop_back();                   //@cut
    return Last;
}

// 큐. 맨 뒤에 넣고 맨 앞에서 꺼낸다
void Enqueue(std::vector<int>& Queue, int Value)
{
    Queue.push_back(Value);             //@in
}
int Dequeue(std::vector<int>& Queue)
{
    const int First = Queue.front();    //@front
    Queue.erase(Queue.begin());         //@shift
    return First;
}
//>
