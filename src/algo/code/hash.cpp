#include <string>
#include <utility>
#include <vector>

struct Entry
{
    int Key;
    std::string Name;
};

//<
// 번호를 나눈 나머지로 넣을 칸을 정한다. 번호는 0 이상이고 겹치지 않는다
class HashTable
{
public:
    explicit HashTable(int BucketCount) : Buckets(BucketCount) {}

    void Add(int Key, std::string Name)
    {
        Buckets[BucketOf(Key)].push_back({Key, std::move(Name)});
    }

    const Entry* Find(int Key) const
    {
        const auto& Bucket = Buckets[BucketOf(Key)];    //@bucket
        for (const Entry& Item : Bucket)
            if (Item.Key == Key)                        //@compare
                return &Item;                           //@found
        return nullptr;                                 //@none
    }

private:
    int BucketOf(int Key) const
    {
        return Key % static_cast<int>(Buckets.size());  //@hash
    }
    std::vector<std::vector<Entry>> Buckets;
};
//>
