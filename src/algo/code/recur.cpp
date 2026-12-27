//<
// N부터 0까지 더한다. N은 0 이상이어야 한다
int Sum(int N)                      //@enter
{
    if (N == 0) return 0;           //@base
    const int Rest = Sum(N - 1);    //@call
    return N + Rest;                //@ret
}
//>
