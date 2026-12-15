const graphs = {
  "kth-largest-element-in-a-stream": {
    name: "Min-heap of size k",
    pattern: "Heap",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Keep the k largest values seen so far in a min-heap. Once it holds k values, its smallest element is the kth largest overall.",
    time: "O(n log k) to build, O(log k) per add",
    space: "O(k)",
    code: `class KthLargest {
    int limit;
    priority_queue<int, vector<int>, greater<int>> largest;

public:
    KthLargest(int k, vector<int>& nums) : limit(k) {
        for (int value : nums) add(value);
    }

    int add(int val) {
        largest.push(val);
        if (largest.size() > limit) largest.pop();
        return largest.top();
    }
};`,
    neetcode: {
      file: "0703-kth-largest-element-in-a-stream.cpp",
      name: "Build then trim a min-heap",
      time: "O(n log n) to build, O(log k) per add",
      space: "O(n + k) peak",
      comparison: "Both keep a min-heap. NeetCode inserts all n initial values before trimming; the primary trims after every insertion, saving memory when k is small.",
      code: `class KthLargest {
public:
    KthLargest(int k, vector<int>& nums) {
        this->k = k;
        for (int i = 0; i < nums.size(); i++) {
            pq.push(nums[i]);
        }
        while (pq.size() > this->k) {
            pq.pop();
        }
    }

    int add(int val) {
        pq.push(val);
        if (pq.size() > k) {
            pq.pop();
        }
        return pq.top();
    }

private:
    int k;
    priority_queue<int, vector<int>, greater<int>> pq;
};`,
    },
  },
  "last-stone-weight": {
    name: "Max-heap simulation",
    pattern: "Heap",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "A max-heap exposes the two heaviest stones for each round. Only put their difference back if they have unequal weights.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    int lastStoneWeight(vector<int>& stones) {
        priority_queue<int> weights(stones.begin(), stones.end());
        while (weights.size() >= 2) {
            int heavy = weights.top();
            weights.pop();
            int light = weights.top();
            weights.pop();
            if (heavy > light) weights.push(heavy - light);
        }
        return weights.empty() ? 0 : weights.top();
    }
};`,
    neetcode: {
      file: "1046-last-stone-weight.cpp",
      name: "Max-heap simulation",
      time: "O(n log n)",
      space: "O(n)",
      comparison: "Both smash the two heap maxima. NeetCode pushes each stone separately; the primary builds the heap in linear time, though the full simulation still takes O(n log n).",
      code: `class Solution {
public:
    int lastStoneWeight(vector<int>& stones) {
        priority_queue<int> pq;
        for (int i = 0; i < stones.size(); i++) {
            pq.push(stones[i]);
        }

        while (pq.size() > 1) {
            int y = pq.top();
            pq.pop();
            int x = pq.top();
            pq.pop();
            if (y > x) {
                pq.push(y - x);
            }
        }

        if (pq.empty()) {
            return 0;
        }
        return pq.top();
    }
};`,
    },
  },
  "k-closest-points-to-origin": {
    name: "Max-heap of size k",
    pattern: "Heap",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Compare squared distances to avoid square roots. Evict the farthest point whenever the max-heap grows beyond k, leaving exactly the k closest.",
    time: "O(n log k)",
    space: "O(k)",
    code: `class Solution {
public:
    vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
        priority_queue<pair<long long, int>> closest;
        for (int i = 0; i < ssize(points); ++i) {
            long long x = points[i][0], y = points[i][1];
            closest.emplace(x * x + y * y, i);
            if (closest.size() > k) closest.pop();
        }

        vector<vector<int>> result;
        while (!closest.empty()) {
            result.push_back(points[closest.top().second]);
            closest.pop();
        }
        return result;
    }
};`,
    neetcode: {
      file: "0973-k-closest-points-to-origin.cpp",
      name: "Min-heap of all points",
      time: "O(n + k log n)",
      space: "O(n)",
      comparison: "NeetCode heapifies all points and extracts the nearest first. The primary keeps only k points in a max-heap, trading sorted output for lower memory when k is small.",
      code: `class Solution {
public:
    vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
        vector<vector<int>> triples;
        for (const auto& p : points) {
            triples.push_back({p[0] * p[0] + p[1] * p[1], p[0], p[1]});
        }

        priority_queue<vector<int>, vector<vector<int>>, greater<vector<int>>>
            pq(triples.begin(), triples.end());
        vector<vector<int>> res;
        while (k--) {
            vector<int> el = pq.top();
            pq.pop();
            res.push_back({el[1], el[2]});
        }
        return res;
    }
};`,
    },
  },
  "kth-largest-element-in-an-array": {
    name: "Randomized quickselect",
    pattern: "Quick Select",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Partition the array into values below, equal to and above a random pivot. Keep only the region containing index n − k, stopping immediately if it lies in the equal block.",
    time: "O(n) expected, O(n²) worst case",
    space: "O(1)",
    code: `class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        int target = ssize(nums) - k;
        int left = 0, right = ssize(nums) - 1;
        mt19937 rng(random_device{}());
        while (left < right) {
            int pivot = nums[uniform_int_distribution<int>(left, right)(rng)];
            int low = left, high = right, i = left;
            while (i <= high) {
                if (nums[i] < pivot) swap(nums[i++], nums[low++]);
                else if (nums[i] > pivot) swap(nums[i], nums[high--]);
                else ++i;
            }
            if (target < low) right = low - 1;
            else if (target > high) left = high + 1;
            else return pivot;
        }
        return nums[left];
    }
};`,
    neetcode: {
      file: "0215-kth-largest-element-in-an-array.cpp",
      name: "Recursive three-way quickselect",
      time: "O(n) expected, O(n²) worst case",
      space: "O(n) expected, O(n²) worst case",
      comparison: "Both partition around a random pivot and group ties. NeetCode preserves the input with three vectors per call; the primary rearranges it in place and avoids recursive allocations.",
      code: `class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        static thread_local mt19937 rng(random_device{}());
        int pivot = nums[uniform_int_distribution<int>(0, ssize(nums) - 1)(rng)];
        vector<int> left, mid, right;
        for (int num : nums) {
            if (num > pivot) left.push_back(num);
            else if (num == pivot) mid.push_back(num);
            else right.push_back(num);
        }
        if (k <= ssize(left)) return findKthLargest(left, k);
        if (k <= ssize(left) + ssize(mid)) return mid[0];
        return findKthLargest(right, k - ssize(left) - ssize(mid));
    }
};`,
    },
  },
  "task-scheduler": {
    name: "Frequency-based slot counting",
    pattern: "Greedy",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "If the highest frequency is f, its first f − 1 occurrences start blocks of at least n + 1 slots, followed by one final slot per tied task. When other tasks fill all gaps, the answer is simply the task count.",
    time: "O(t) for t tasks",
    space: "O(1)",
    code: `class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        if (tasks.empty()) return 0;
        int counts[26] = {};
        for (char task : tasks) ++counts[task - 'A'];

        int peak = ranges::max(counts);
        int tied = ranges::count(counts, peak);
        int slots = (peak - 1) * (n + 1) + tied;
        return max(static_cast<int>(tasks.size()), slots);
    }
};`,
    neetcode: {
      file: "0621-task-scheduler.cpp",
      name: "Max-heap and cooldown queue",
      time: "O(t + idle) for 26 task types",
      space: "O(1) for 26 task types",
      comparison: "NeetCode simulates every time slot, including idle ones, with a heap and a queue. The primary counts slots directly, so its runtime does not grow with the cooldown.",
      code: `class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        priority_queue<int> pq;
        queue<vector<int>> q;
        vector<int> counter(26);

        for (char task : tasks) ++counter[task - 'A'];
        for (int i = 0; i < 26; ++i) {
            if (counter[i]) pq.push(counter[i]);
        }

        int time = 0;
        while (!q.empty() || !pq.empty()) {
            ++time;
            if (!pq.empty()) {
                if (pq.top() > 1) q.push({pq.top() - 1, time + n});
                pq.pop();
            }
            if (!q.empty() && q.front()[1] == time) {
                pq.push(q.front()[0]);
                q.pop();
            }
        }
        return time;
    }
};`,
    },
  },
  "design-twitter": {
    name: "Heap merge of author timelines",
    pattern: "Heap",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Keep only each user's newest ten posts, since older posts can never make a top-ten feed. Merge the latest posts from the user and their f followees with a max-heap; u counts users and e counts follow links.",
    time: "O(f + 1) per feed, O(1) otherwise, on average",
    space: "O(u + e)",
    code: `class Twitter {
    int timestamp = 0;
    unordered_map<int, unordered_set<int>> following;
    unordered_map<int, deque<pair<int, int>>> posts;

public:
    Twitter() = default;

    void postTweet(int userId, int tweetId) {
        auto& recent = posts[userId];
        recent.emplace_front(++timestamp, tweetId);
        if (recent.size() > 10) recent.pop_back();
    }

    vector<int> getNewsFeed(int userId) {
        // Each entry is {timestamp, author, index in recent posts}.
        vector<array<int, 3>> heads;
        auto include = [&](int author) {
            auto it = posts.find(author);
            if (it != posts.end()) {
                heads.push_back({it->second.front().first, author, 0});
            }
        };
        include(userId);
        for (int author : following[userId]) include(author);

        priority_queue<array<int, 3>> newest(heads.begin(), heads.end());
        vector<int> feed;
        while (!newest.empty() && feed.size() < 10) {
            auto [time, author, index] = newest.top();
            newest.pop();
            const auto& recent = posts.at(author);
            feed.push_back(recent[index].second);
            if (++index < ssize(recent)) {
                newest.push({recent[index].first, author, index});
            }
        }
        return feed;
    }

    void follow(int followerId, int followeeId) {
        if (followerId != followeeId) following[followerId].insert(followeeId);
    }

    void unfollow(int followerId, int followeeId) {
        following[followerId].erase(followeeId);
    }
};`,
    neetcode: {
      file: "0355-design-twitter.cpp",
      name: "Reverse chronological scan",
      time: "O(p + 1) per feed, O(1) amortized otherwise, on average",
      space: "O(p + u + e)",
      comparison: "NeetCode scans a global log backward and may inspect all p posts. The primary merges only followed timelines and keeps at most ten posts per author.",
      code: `class Twitter {
public:
    Twitter() = default;

    void postTweet(int userId, int tweetId) {
        posts.push_back({userId, tweetId});
    }

    vector<int> getNewsFeed(int userId) {
        int count = 10;
        vector<int> result;

        const auto& following = followMap[userId];
        for (int i = ssize(posts) - 1; i >= 0; i--) {
            if (count == 0) {
                break;
            }

            int followingId = posts[i].first;
            int tweetId = posts[i].second;
            if (following.contains(followingId) || followingId == userId) {
                result.push_back(tweetId);
                count--;
            }
        }

        return result;
    }

    void follow(int followerId, int followeeId) {
        followMap[followerId].insert(followeeId);
    }

    void unfollow(int followerId, int followeeId) {
        followMap[followerId].erase(followeeId);
    }

private:
    vector<pair<int, int>> posts;
    unordered_map<int, unordered_set<int>> followMap;
};`,
    },
  },
  "find-median-from-data-stream": {
    name: "Balanced dual heaps",
    pattern: "Heap",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Split the stream into a lower max-heap and an upper min-heap, keeping the lower half equal in size or one larger. Their roots expose the middle value or pair.",
    time: "O(log n) per insertion, O(1) per median",
    space: "O(n)",
    code: `class MedianFinder {
    priority_queue<int> lower;
    priority_queue<int, vector<int>, greater<int>> upper;

public:
    MedianFinder() = default;

    void addNum(int num) {
        lower.push(num);
        upper.push(lower.top());
        lower.pop();
        if (upper.size() > lower.size()) {
            lower.push(upper.top());
            upper.pop();
        }
    }

    double findMedian() {
        if (lower.size() > upper.size()) return lower.top();
        return (static_cast<double>(lower.top()) + upper.top()) / 2.0;
    }
};`,
    neetcode: {
      file: "0295-find-median-from-data-stream.cpp",
      name: "Dual heaps with conditional insertion",
      time: "O(log n) per insertion, O(1) per median",
      space: "O(n)",
      comparison: "Both balance a max-heap and a min-heap. NeetCode uses more branches to avoid unnecessary transfers; the primary always moves the lower maximum before rebalancing.",
      code: `class MedianFinder {
public:
    MedianFinder() = default;

    void addNum(int num) {
        if (lower.empty()) {
            lower.push(num);
            return;
        }

        if (lower.size() > higher.size()) {
            if (lower.top() > num) {
                higher.push(lower.top());
                lower.pop();
                lower.push(num);
            } else {
                higher.push(num);
            }
        } else {
            if (num > higher.top()) {
                lower.push(higher.top());
                higher.pop();
                higher.push(num);
            } else {
                lower.push(num);
            }
        }
    }

    double findMedian() {
        double result = 0.0;

        if (lower.size() == higher.size()) {
            result = lower.top() + (double(higher.top()) - lower.top()) / 2.0;
        } else {
            if (lower.size() > higher.size()) {
                result = lower.top();
            } else {
                result = higher.top();
            }
        }

        return result;
    }

private:
    priority_queue<int> lower;
    priority_queue<int, vector<int>, greater<int>> higher;
};`,
    },
  },
  subsets: {
    name: "Backtracking over increasing indices",
    approach: "Record the current subset at every node, including the empty root. Only extend it with later indices so each subset has exactly one construction order.",
    time: "O(n · 2ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<vector<int>> result;
        vector<int> path;
        function<void(int)> search = [&](int start) {
            result.push_back(path);
            for (int i = start; i < ssize(nums); ++i) {
                path.push_back(nums[i]);
                search(i + 1);
                path.pop_back();
            }
        };
        search(0);
        return result;
    }
};`,
    neetcode: {
      file: "0078-subsets.cpp",
      name: "Backtracking over increasing indices",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      comparison: "Both record each prefix before trying later indices. NeetCode passes the path and output to a private DFS helper; the primary captures them in a local lambda.",
      code: `class Solution {
public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<int> curr;
        vector<vector<int>> result;
        dfs(nums, 0, curr, result);
        return result;
    }

private:
    void dfs(vector<int>& nums, int start, vector<int>& curr, vector<vector<int>>& result) {
        result.push_back(curr);
        for (int i = start; i < nums.size(); i++) {
            curr.push_back(nums[i]);
            dfs(nums, i + 1, curr, result);
            curr.pop_back();
        }
    }
};`,
    },
  },
  "combination-sum": {
    name: "Sorted backtracking with reuse",
    pattern: "Backtracking",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Sort the n candidates so the search can stop when a value exceeds the remainder, and recurse from the same index to allow reuse without reordering. The maximum depth d is the target divided by the smallest candidate, rounded down.",
    time: "O(n log n + (d + 1) · C(n + d, d))",
    space: "O(d + log n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        ranges::sort(candidates);
        vector<vector<int>> result;
        vector<int> path;
        function<void(int, int)> search = [&](int start, int remaining) {
            if (remaining == 0) {
                result.push_back(path);
                return;
            }
            for (int i = start; i < ssize(candidates); ++i) {
                if (candidates[i] > remaining) break;
                path.push_back(candidates[i]);
                search(i, remaining - candidates[i]);
                path.pop_back();
            }
        };
        search(0, target);
        return result;
    }
};`,
    neetcode: {
      file: "0039-combination-sum.cpp",
      name: "Take-or-skip backtracking",
      time: "O((n + d) · C(n + d, d))",
      space: "O(n + d) excluding output",
      comparison: "NeetCode keeps the input order and recursively takes or skips each value. The primary sorts first, so one oversized candidate rules out every later choice.",
      code: `class Solution {
public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        vector<int> curr;
        vector<vector<int>> res;
        helper(candidates, target, 0, curr, res);
        return res;
    }

private:
    void helper(vector<int>& cands, int target, int i,
                vector<int>& curr, vector<vector<int>>& res) {
        if (target == 0) {
            res.push_back(curr);
            return;
        }
        if (i >= ssize(cands) || target < 0) return;

        curr.push_back(cands[i]);
        helper(cands, target - cands[i], i, curr, res);
        curr.pop_back();
        helper(cands, target, i + 1, curr, res);
    }
};`,
    },
  },
  permutations: {
    name: "In-place swap backtracking",
    approach: "Fix the next position by swapping each remaining value into it. Undo the swap after exploring the suffix so the next branch starts with the same choices.",
    time: "O(n · n!)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> permute(vector<int>& nums) {
        vector<vector<int>> result;
        function<void(int)> search = [&](int pos) {
            if (pos == ssize(nums)) {
                result.push_back(nums);
                return;
            }
            for (int i = pos; i < ssize(nums); ++i) {
                swap(nums[pos], nums[i]);
                search(pos + 1);
                swap(nums[pos], nums[i]);
            }
        };
        search(0);
        return result;
    }
};`,
    neetcode: {
      file: "0046-permutations.cpp",
      name: "In-place swap backtracking",
      time: "O(n · n!)",
      space: "O(n) excluding output",
      comparison: "Both swap a choice into the next position and undo it on return. NeetCode passes the array and result by reference; the primary captures them and passes only the position.",
      code: `class Solution {
public:
    vector<vector<int>> permute(vector<int>& nums) {
        vector<vector<int>> result;
        dfs(nums, 0, result);
        return result;
    }

private:
    void dfs(vector<int>& nums, int start, vector<vector<int>>& result) {
        if (start == nums.size()) {
            result.push_back(nums);
            return;
        }
        for (int i = start; i < nums.size(); i++) {
            swap(nums[i], nums[start]);
            dfs(nums, start + 1, result);
            swap(nums[i], nums[start]);
        }
    }
};`,
    },
  },
  "subsets-ii": {
    name: "Duplicate-skipping backtracking",
    pattern: "Backtracking",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Sort to group equal values, then skip repeats only among choices at the same depth. A deeper call can still take another copy of the same value.",
    time: "O(n · 2ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        ranges::sort(nums);
        vector<vector<int>> result;
        vector<int> path;
        function<void(int)> search = [&](int start) {
            result.push_back(path);
            for (int i = start; i < ssize(nums); ++i) {
                if (i > start && nums[i] == nums[i - 1]) continue;
                path.push_back(nums[i]);
                search(i + 1);
                path.pop_back();
            }
        };
        search(0);
        return result;
    }
};`,
    neetcode: {
      file: "0090-subsets-ii.cpp",
      name: "Sorted DFS with duplicate skipping",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      comparison: "Both sort first and skip equal siblings only when i exceeds the start index. NeetCode uses a separate DFS helper; the primary keeps the same rule inside a lambda.",
      code: `class Solution {
public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        sort(nums.begin(), nums.end());

        vector<int> curr;
        vector<vector<int>> result;

        dfs(nums, 0, curr, result);
        return result;
    }

private:
    void dfs(vector<int>& nums, int start, vector<int>& curr, vector<vector<int>>& result) {
        result.push_back(curr);
        for (int i = start; i < nums.size(); i++) {
            if (i > start && nums[i] == nums[i - 1]) {
                continue;
            }
            curr.push_back(nums[i]);
            dfs(nums, i + 1, curr, result);
            curr.pop_back();
        }
    }
};`,
    },
  },
  "combination-sum-ii": {
    name: "Sorted single-use backtracking",
    pattern: "Backtracking",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Sort and skip duplicate choices at each depth, advancing past each selected index so it is used only once. Stop the loop as soon as a candidate exceeds the remaining sum.",
    time: "O(n · 2ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> combinationSum2(vector<int>& candidates, int target) {
        ranges::sort(candidates);
        vector<vector<int>> result;
        vector<int> path;
        function<void(int, int)> search = [&](int start, int remaining) {
            if (remaining == 0) {
                result.push_back(path);
                return;
            }
            for (int i = start; i < ssize(candidates); ++i) {
                if (candidates[i] > remaining) break;
                if (i > start && candidates[i] == candidates[i - 1]) continue;
                path.push_back(candidates[i]);
                search(i + 1, remaining - candidates[i]);
                path.pop_back();
            }
        };
        search(0, target);
        return result;
    }
};`,
    neetcode: {
      file: "0040-combination-sum-ii.cpp",
      name: "Running-sum backtracking",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      comparison: "Both sort and skip duplicate siblings. NeetCode rejects excessive sums inside the next call; the primary checks the remainder before recursing and stops the loop early.",
      code: `class Solution {
public:
    vector<vector<int>> combinationSum2(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());

        vector<int> curr;
        vector<vector<int>> result;

        dfs(candidates, target, 0, 0, curr, result);
        return result;
    }

private:
    void dfs(vector<int>& candidates, int target, int sum, int start,
             vector<int>& curr, vector<vector<int>>& result) {
        if (sum > target) {
            return;
        }
        if (sum == target) {
            result.push_back(curr);
            return;
        }
        for (int i = start; i < candidates.size(); i++) {
            if (i > start && candidates[i] == candidates[i - 1]) {
                continue;
            }
            curr.push_back(candidates[i]);
            dfs(candidates, target, sum + candidates[i], i + 1, curr, result);
            curr.pop_back();
        }
    }
};`,
    },
  },
  "word-search": {
    name: "In-place DFS backtracking",
    pattern: "Backtracking",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Try each cell as the start of the length-L word, temporarily marking matched cells so a path cannot reuse them. Restore the board on return, even when a match succeeds.",
    time: "O(mn · 3ᴸ)",
    space: "O(min(mn, L))",
    code: `class Solution {
public:
    bool exist(vector<vector<char>>& board, string word) {
        if (word.empty()) return true;
        if (board.empty()) return false;
        int rows = board.size(), cols = board[0].size();
        if (ssize(word) > rows * cols) return false;

        function<bool(int, int, int)> match = [&](int r, int c, int i) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
            if (board[r][c] != word[i]) return false;
            if (i + 1 == ssize(word)) return true;

            board[r][c] = '#';
            bool found = match(r - 1, c, i + 1) || match(r + 1, c, i + 1)
                      || match(r, c - 1, i + 1) || match(r, c + 1, i + 1);
            board[r][c] = word[i];
            return found;
        };

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (match(r, c, 0)) return true;
            }
        }
        return false;
    }
};`,
    neetcode: {
      file: "0079-word-search.cpp",
      name: "In-place DFS with start filtering",
      time: "O(mn · 3ᴸ)",
      space: "O(min(mn, L))",
      comparison: "Both mark and restore cells during DFS. NeetCode filters starting cells by the first letter; the primary checks it inside DFS and rejects words longer than the board up front.",
      code: `class Solution {
public:
    bool exist(vector<vector<char>>& board, string word) {
        if (word.empty()) return true;
        if (board.empty() || board[0].empty()) return false;
        int m = board.size();
        int n = board[0].size();

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (board[i][j] == word[0]) {
                    if (dfs(board, word, 0, i, j, m, n)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

private:
    bool dfs(vector<vector<char>>& board, const string& word,
        int index, int i, int j, int m, int n) {
        if (i < 0 || i >= m || j < 0 || j >= n || board[i][j] != word[index]) {
            return false;
        }
        if (index == word.size() - 1) {
            return true;
        }

        board[i][j] = '#';

        bool found = dfs(board, word, index + 1, i - 1, j, m, n)
            || dfs(board, word, index + 1, i + 1, j, m, n)
            || dfs(board, word, index + 1, i, j - 1, m, n)
            || dfs(board, word, index + 1, i, j + 1, m, n);
        board[i][j] = word[index];
        return found;
    }
};`,
    },
  },
  "palindrome-partitioning": {
    name: "Palindrome DP and backtracking",
    pattern: "Backtracking",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Precompute which substrings are palindromes by checking their endpoints and interiors. Backtrack over valid prefix cuts, recording a partition only when it consumes the whole string.",
    time: "O(n · 2ⁿ)",
    space: "O(n²) excluding output",
    code: `class Solution {
public:
    vector<vector<string>> partition(string s) {
        int n = s.size();
        vector<vector<bool>> palindrome(n, vector<bool>(n));
        for (int i = n - 1; i >= 0; --i) {
            for (int j = i; j < n; ++j) {
                palindrome[i][j] = s[i] == s[j] &&
                    (j - i < 2 || palindrome[i + 1][j - 1]);
            }
        }

        vector<vector<string>> result;
        vector<string> path;
        function<void(int)> search = [&](int start) {
            if (start == n) {
                result.push_back(path);
                return;
            }
            for (int end = start; end < n; ++end) {
                if (!palindrome[start][end]) continue;
                path.push_back(s.substr(start, end - start + 1));
                search(end + 1);
                path.pop_back();
            }
        };
        search(0);
        return result;
    }
};`,
    neetcode: {
      file: "0131-palindrome-partitioning.cpp",
      name: "DFS with two-pointer checks",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      comparison: "NeetCode checks each candidate with two pointers, using linear auxiliary space. The primary spends quadratic space to avoid rechecking substrings across partitions.",
      code: `class Solution {
public:
    vector<vector<string>> partition(string s) {
        vector<string> curr;
        vector<vector<string>> result;
        dfs(s, 0, curr, result);
        return result;
    }

private:
    void dfs(const string& s, int start, vector<string>& curr, vector<vector<string>>& result) {
        if (start == s.size()) {
            result.push_back(curr);
            return;
        }
        for (int i = start; i < s.size(); i++) {
            if (isPalindrome(s, start, i)) {
                string str = s.substr(start, i - start + 1);
                curr.push_back(str);
                dfs(s, i + 1, curr, result);
                curr.pop_back();
            }
        }
    }
    bool isPalindrome(const string& s, int left, int right) {
        while (left < right) {
            if (s[left] != s[right]) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }
};`,
    },
  },
  "letter-combinations-of-a-phone-number": {
    name: "Digit-by-digit backtracking",
    pattern: "Backtracking",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Fill one position per digit, branching over its keypad letters. Each complete path yields a string of length n, with at most four choices per position.",
    time: "O(n · 4ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<string> letterCombinations(string digits) {
        if (digits.empty()) return {};
        constexpr string_view keys[] = {"", "", "abc", "def", "ghi", "jkl",
                               "mno", "pqrs", "tuv", "wxyz"};
        vector<string> result;
        string path(digits.size(), ' ');
        function<void(int)> search = [&](int pos) {
            if (pos == ssize(digits)) {
                result.push_back(path);
                return;
            }
            for (char letter : keys[digits[pos] - '0']) {
                path[pos] = letter;
                search(pos + 1);
            }
        };
        search(0);
        return result;
    }
};`,
    neetcode: {
      file: "0017-letter-combinations-of-a-phone-number.cpp",
      name: "Keypad map and backtracking",
      time: "O(n · 4ⁿ)",
      space: "O(n) excluding output",
      comparison: "Both branch once per keypad letter. NeetCode looks up a hash map and appends then removes letters; the primary indexes a fixed table and overwrites one character per depth.",
      code: `class Solution {
public:
    vector<string> letterCombinations(string digits) {
        if (digits.empty()) {
            return {};
        }

        unordered_map<char, string> m = {
            {'2', "abc"},
            {'3', "def"},
            {'4', "ghi"},
            {'5', "jkl"},
            {'6', "mno"},
            {'7', "pqrs"},
            {'8', "tuv"},
            {'9', "wxyz"}
        };
        string curr = "";
        vector<string> result;

        dfs(digits, 0, m, curr, result);
        return result;
    }

private:
    void dfs(const string& digits, int index, unordered_map<char, string>& m,
             string& curr, vector<string>& result) {
        if (index == digits.size()) {
            result.push_back(curr);
            return;
        }
        string str = m[digits[index]];
        for (int i = 0; i < str.size(); i++) {
            curr.push_back(str[i]);
            dfs(digits, index + 1, m, curr, result);
            curr.pop_back();
        }
    }
};`,
    },
  },
  "n-queens": {
    name: "Column and diagonal tracking",
    pattern: "Backtracking",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Place one queen per row, tracking occupied columns and diagonals by the sum and difference of coordinates. Each check is constant time, and copying each of the s solutions costs O(n²).",
    time: "O(n · n! + s · n²)",
    space: "O(n²) excluding output",
    code: `class Solution {
public:
    vector<vector<string>> solveNQueens(int n) {
        vector<vector<string>> result;
        vector<string> board(n, string(n, '.'));
        vector<bool> columns(n), sums(2 * n - 1), differences(2 * n - 1);
        function<void(int)> place = [&](int row) {
            if (row == n) {
                result.push_back(board);
                return;
            }
            for (int col = 0; col < n; ++col) {
                int sum = row + col, diff = row - col + n - 1;
                if (columns[col] || sums[sum] || differences[diff]) continue;

                board[row][col] = 'Q';
                columns[col] = sums[sum] = differences[diff] = true;
                place(row + 1);
                columns[col] = sums[sum] = differences[diff] = false;
                board[row][col] = '.';
            }
        };
        place(0);
        return result;
    }
};`,
    neetcode: {
      file: "0051-n-queens.cpp",
      name: "Column and diagonal hash sets",
      time: "O(n · n! + s · n²) average",
      space: "O(n²) excluding output",
      comparison: "Both check columns and two diagonals before placing a queen. NeetCode stores signed diagonal keys in hash sets; the primary offsets the differences to index arrays directly.",
      code: `class Solution {
private:
    unordered_set<int> cols;
    unordered_set<int> negDiag;
    unordered_set<int> posDiag;

    void backtrack(int n, int row, vector<vector<string>>& res, vector<string>& board) {
        if (row == n) {
            res.push_back(board);
            return;
        }

        for (int col = 0; col < n; col++) {
            if (cols.contains(col) || negDiag.contains(row - col) ||
                posDiag.contains(row + col)) {
                continue;
            }

            cols.insert(col);
            negDiag.insert(row - col);
            posDiag.insert(row + col);
            board[row][col] = 'Q';

            backtrack(n, row + 1, res, board);

            cols.erase(col);
            negDiag.erase(row - col);
            posDiag.erase(row + col);
            board[row][col] = '.';
        }
    }

public:
    vector<vector<string>> solveNQueens(int n) {
        vector<vector<string>> res;
        vector<string> board(n, string(n, '.'));
        backtrack(n, 0, res, board);
        return res;
    }
};`,
    },
  },
  "number-of-islands": {
    name: "BFS flood fill",
    pattern: "Graph",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Each unvisited land cell starts a new island. Flood-fill it with a queue, changing land to water as soon as it is enqueued so each cell is counted once.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    int numIslands(vector<vector<char>>& grid) {
        if (grid.empty()) return 0;
        int rows = grid.size(), cols = grid[0].size();
        int islands = 0;
        queue<pair<int, int>> pending;
        auto visit = [&](int r, int c) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return;
            if (grid[r][c] != '1') return;
            grid[r][c] = '0';
            pending.emplace(r, c);
        };

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] != '1') continue;
                ++islands;
                visit(r, c);
                while (!pending.empty()) {
                    auto [x, y] = pending.front();
                    pending.pop();
                    visit(x - 1, y);
                    visit(x + 1, y);
                    visit(x, y - 1);
                    visit(x, y + 1);
                }
            }
        }
        return islands;
    }
};`,
    neetcode: {
      file: "0200-number-of-islands.cpp",
      name: "Recursive DFS flood fill",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "Both sink visited land in place. NeetCode’s recursive DFS uses less code, while the primary BFS avoids deep calls on winding islands.",
      code: `class Solution {
public:
    int numIslands(vector<vector<char>>& grid) {
        if (grid.empty()) return 0;
        int m = grid.size();
        int n = grid[0].size();

        int result = 0;

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == '1') {
                    dfs(grid, i, j, m, n);
                    result++;
                }
            }
        }

        return result;
    }

private:
    void dfs(vector<vector<char>>& grid, int i, int j, int m, int n) {
        if (i < 0 || i >= m || j < 0 || j >= n || grid[i][j] == '0') {
            return;
        }
        grid[i][j] = '0';

        dfs(grid, i - 1, j, m, n);
        dfs(grid, i + 1, j, m, n);
        dfs(grid, i, j - 1, m, n);
        dfs(grid, i, j + 1, m, n);
    }
};`,
    },
  },
  "clone-graph": {
    name: "BFS with a clone map",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Map each original node to its unique clone as soon as it is discovered. Traverse the original graph once, wiring every edge to the mapped neighbor so cycles and shared references are preserved.",
    time: "O(V + E) average",
    space: "O(V) excluding output",
    code: `class Solution {
public:
    Node* cloneGraph(Node* node) {
        if (!node) return nullptr;
        unordered_map<Node*, Node*> copies;
        queue<Node*> pending;
        copies[node] = new Node(node->val);
        pending.push(node);

        while (!pending.empty()) {
            Node* current = pending.front();
            pending.pop();
            for (Node* neighbor : current->neighbors) {
                if (!copies.contains(neighbor)) {
                    copies[neighbor] = new Node(neighbor->val);
                    pending.push(neighbor);
                }
                copies[current]->neighbors.push_back(copies[neighbor]);
            }
        }
        return copies[node];
    }
};`,
    neetcode: {
      file: "0133-clone-graph.cpp",
      name: "BFS with a clone map",
      time: "O(V + E) average",
      space: "O(V) excluding output",
      comparison: "Both map nodes to clones before queuing them. NeetCode keeps the map on the class and clears it for each call; the primary scopes it to the traversal.",
      code: `class Solution {
public:
    Node* cloneGraph(Node* node) {
        m.clear();
        if (node == nullptr) {
            return nullptr;
        }

        Node* copy = new Node(node->val);
        m[node] = copy;

        queue<Node*> q;
        q.push(node);

        while (!q.empty()) {
            Node* curr = q.front();
            q.pop();

            for (int i = 0; i < curr->neighbors.size(); i++) {
                Node* neighbor = curr->neighbors[i];

                if (m.find(neighbor) == m.end()) {
                    m[neighbor] = new Node(neighbor->val);
                    q.push(neighbor);
                }

                m[curr]->neighbors.push_back(m[neighbor]);
            }
        }

        return copy;
    }

private:
    unordered_map<Node*, Node*> m;
};`,
    },
  },
  "max-area-of-island": {
    name: "Iterative DFS flood fill",
    pattern: "Graph",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Use an explicit stack to count the land cells in each connected component. Mark land when pushing it to prevent double counting, and keep the largest completed area.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        if (grid.empty()) return 0;
        int rows = grid.size(), cols = grid[0].size();
        int largest = 0;
        stack<pair<int, int>> pending;
        auto visit = [&](int r, int c) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return;
            if (grid[r][c] == 0) return;
            grid[r][c] = 0;
            pending.emplace(r, c);
        };

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] == 0) continue;
                int area = 0;
                visit(r, c);
                while (!pending.empty()) {
                    auto [x, y] = pending.top();
                    pending.pop();
                    ++area;
                    visit(x - 1, y);
                    visit(x + 1, y);
                    visit(x, y - 1);
                    visit(x, y + 1);
                }
                largest = max(largest, area);
            }
        }
        return largest;
    }
};`,
    neetcode: {
      file: "0695-max-area-of-island.cpp",
      name: "Recursive DFS area summation",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "NeetCode sums the areas returned by four recursive DFS calls. The primary counts cells popped from an explicit stack, avoiding call-stack limits on large islands.",
      code: `class Solution {
public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        if (grid.empty()) return 0;
        int m = grid.size();
        int n = grid[0].size();

        int result = 0;

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 1) {
                    result = max(result, dfs(grid, i, j, m, n));
                }
            }
        }

        return result;
    }

private:
    int dfs(vector<vector<int>>& grid, int i, int j, int m, int n) {
        if (i < 0 || i >= m || j < 0 || j >= n || grid[i][j] == 0) {
            return 0;
        }
        grid[i][j] = 0;

        return 1 + dfs(grid, i - 1, j, m, n) + dfs(grid, i + 1, j, m, n)
            + dfs(grid, i, j - 1, m, n) + dfs(grid, i, j + 1, m, n);
    }
};`,
    },
  },
  "pacific-atlantic-water-flow": {
    name: "Reverse multi-source BFS",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Reverse the flow: start on each ocean's borders and move only to cells of equal or greater height. The intersection of the two searches contains every cell that can drain to both oceans.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        if (heights.empty() || heights[0].empty()) return {};
        int rows = heights.size(), cols = heights[0].size();
        auto reachable = [&](int coastRow, int coastCol) {
            vector<vector<bool>> seen(rows, vector<bool>(cols));
            queue<pair<int, int>> pending;
            auto visit = [&](int r, int c) {
                if (seen[r][c]) return;
                seen[r][c] = true;
                pending.emplace(r, c);
            };
            for (int r = 0; r < rows; ++r) visit(r, coastCol);
            for (int c = 0; c < cols; ++c) visit(coastRow, c);

            constexpr int step[] = {-1, 0, 1, 0, -1};
            while (!pending.empty()) {
                auto [r, c] = pending.front();
                pending.pop();
                for (int d = 0; d < 4; ++d) {
                    int x = r + step[d], y = c + step[d + 1];
                    if (x < 0 || x >= rows || y < 0 || y >= cols) continue;
                    if (heights[x][y] >= heights[r][c]) visit(x, y);
                }
            }
            return seen;
        };

        auto pacific = reachable(0, 0);
        auto atlantic = reachable(rows - 1, cols - 1);
        vector<vector<int>> result;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (pacific[r][c] && atlantic[r][c]) result.push_back({r, c});
            }
        }
        return result;
    }
};`,
    neetcode: {
      file: "0417-pacific-atlantic-water-flow.cpp",
      name: "Reverse DFS from both coasts",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "Both search uphill from each ocean and intersect the results. NeetCode uses recursive DFS; the primary’s BFS queue avoids deep recursion across flat terrain.",
      code: `class Solution {
public:
    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        if (heights.empty() || heights[0].empty()) return {};
        int m = heights.size();
        int n = heights[0].size();

        vector<vector<bool>> pacific(m, vector<bool>(n));
        vector<vector<bool>> atlantic(m, vector<bool>(n));

        for (int i = 0; i < m; i++) {
            dfs(heights, pacific, i, 0, m, n);
            dfs(heights, atlantic, i, n - 1, m, n);
        }

        for (int j = 0; j < n; j++) {
            dfs(heights, pacific, 0, j, m, n);
            dfs(heights, atlantic, m - 1, j, m, n);
        }

        vector<vector<int>> result;

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (pacific[i][j] && atlantic[i][j]) {
                    result.push_back({i, j});
                }
            }
        }

        return result;
    }

private:
    void dfs(vector<vector<int>>& heights, vector<vector<bool>>& visited,
        int i, int j, int m, int n) {
        visited[i][j] = true;

        if (i > 0 && !visited[i - 1][j] && heights[i - 1][j] >= heights[i][j]) {
            dfs(heights, visited, i - 1, j, m, n);
        }
        if (i < m - 1 && !visited[i + 1][j] && heights[i + 1][j] >= heights[i][j]) {
            dfs(heights, visited, i + 1, j, m, n);
        }
        if (j > 0 && !visited[i][j - 1] && heights[i][j - 1] >= heights[i][j]) {
            dfs(heights, visited, i, j - 1, m, n);
        }
        if (j < n - 1 && !visited[i][j + 1] && heights[i][j + 1] >= heights[i][j]) {
            dfs(heights, visited, i, j + 1, m, n);
        }
    }
};`,
    },
  },
  "surrounded-regions": {
    name: "Border-first BFS",
    pattern: "Graph",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Mark every O reachable from a border O as safe. Flip the remaining O cells to X and restore the marked cells.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    void solve(vector<vector<char>>& board) {
        if (board.empty() || board[0].empty()) return;
        int rows = board.size(), cols = board[0].size();
        queue<pair<int, int>> pending;
        auto protect = [&](int r, int c) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return;
            if (board[r][c] != 'O') return;
            board[r][c] = '#';
            pending.emplace(r, c);
        };

        for (int r = 0; r < rows; ++r) {
            protect(r, 0);
            protect(r, cols - 1);
        }
        for (int c = 0; c < cols; ++c) {
            protect(0, c);
            protect(rows - 1, c);
        }
        while (!pending.empty()) {
            auto [r, c] = pending.front();
            pending.pop();
            protect(r - 1, c);
            protect(r + 1, c);
            protect(r, c - 1);
            protect(r, c + 1);
        }

        for (auto& row : board) {
            for (char& cell : row) cell = cell == '#' ? 'O' : 'X';
        }
    }
};`,
    neetcode: {
      file: "0130-surrounded-regions.cpp",
      name: "Border-first DFS",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "Both protect border-connected cells before flipping the rest. NeetCode recursively marks each region with E; the primary queues all border cells together and marks them with #.",
      code: `class Solution {
public:
    void solve(vector<vector<char>>& board) {
        if (board.empty() || board[0].empty()) return;
        int m = board.size();
        int n = board[0].size();

        for (int i = 0; i < m; i++) {
            dfs(board, i, 0, m, n);
            dfs(board, i, n - 1, m, n);
        }

        for (int j = 0; j < n; j++) {
            dfs(board, 0, j, m, n);
            dfs(board, m - 1, j, m, n);
        }

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (board[i][j] == 'O') {
                    board[i][j] = 'X';
                }
                if (board[i][j] == 'E') {
                    board[i][j] = 'O';
                }
            }
        }
    }

private:
    void dfs(vector<vector<char>>& board, int i, int j, int m, int n) {
        if (i < 0 || i >= m || j < 0 || j >= n || board[i][j] != 'O') {
            return;
        }

        board[i][j] = 'E';

        dfs(board, i - 1, j, m, n);
        dfs(board, i + 1, j, m, n);
        dfs(board, i, j - 1, m, n);
        dfs(board, i, j + 1, m, n);
    }
};`,
    },
  },
  "rotting-oranges": {
    name: "Level-order multi-source BFS",
    pattern: "Graph",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Start a multi-source BFS with every rotten orange, processing one layer per minute. Count fresh oranges so the search stops as soon as the last one rots or reports that some are unreachable.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        if (grid.empty()) return 0;
        int rows = grid.size(), cols = grid[0].size();
        queue<pair<int, int>> rotten;
        int fresh = 0;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] == 2) rotten.emplace(r, c);
                if (grid[r][c] == 1) ++fresh;
            }
        }

        int minutes = 0;
        constexpr int step[] = {-1, 0, 1, 0, -1};
        while (fresh > 0 && !rotten.empty()) {
            ++minutes;
            for (int count = rotten.size(); count > 0; --count) {
                auto [r, c] = rotten.front();
                rotten.pop();
                for (int d = 0; d < 4; ++d) {
                    int x = r + step[d], y = c + step[d + 1];
                    if (x < 0 || x >= rows || y < 0 || y >= cols) continue;
                    if (grid[x][y] != 1) continue;
                    grid[x][y] = 2;
                    --fresh;
                    rotten.emplace(x, y);
                }
            }
        }
        return fresh == 0 ? minutes : -1;
    }
};`,
    neetcode: {
      file: "0994-rotting-oranges.cpp",
      name: "Multi-source BFS with a sentinel",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "Both spread rot one BFS layer per minute. NeetCode marks layer boundaries with a sentinel; the primary uses the queue size and stops when no fresh oranges remain.",
      code: `class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        if (grid.empty()) return 0;
        int m = grid.size();
        int n = grid[0].size();

        queue<pair<int, int>> q;
        int fresh = 0;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 2) {
                    q.push({i, j});
                } else if (grid[i][j] == 1) {
                    fresh++;
                }
            }
        }

        q.push({-1, -1});

        int result = -1;

        while (!q.empty()) {
            int row = q.front().first;
            int col = q.front().second;
            q.pop();

            if (row == -1) {
                result++;
                if (!q.empty()) {
                    q.push({-1, -1});
                }
            } else {

                for (int i = 0; i < dirs.size(); i++) {
                    int x = row + dirs[i][0];
                    int y = col + dirs[i][1];

                    if (x < 0 || x >= m || y < 0 || y >= n) {
                        continue;
                    }

                    if (grid[x][y] == 1) {
                        grid[x][y] = 2;
                        fresh--;

                        q.push({x, y});
                    }
                }
            }
        }

        if (fresh == 0) {
            return result;
        }
        return -1;
    }

private:
    vector<vector<int>> dirs = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
};`,
    },
  },
  "walls-and-gates": {
    name: "Multi-source BFS from gates",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Enqueue every gate at distance zero and expand in BFS order. The first visit to an empty room gives its shortest distance to any gate, so its updated value also marks it visited.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    void wallsAndGates(vector<vector<int>>& rooms) {
        if (rooms.empty()) return;
        int rows = rooms.size(), cols = rooms[0].size();
        queue<pair<int, int>> pending;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (rooms[r][c] == 0) pending.emplace(r, c);
            }
        }

        constexpr int step[] = {-1, 0, 1, 0, -1};
        while (!pending.empty()) {
            auto [r, c] = pending.front();
            pending.pop();
            for (int d = 0; d < 4; ++d) {
                int x = r + step[d], y = c + step[d + 1];
                if (x < 0 || x >= rows || y < 0 || y >= cols) continue;
                if (rooms[x][y] != INT_MAX) continue;
                rooms[x][y] = rooms[r][c] + 1;
                pending.emplace(x, y);
            }
        }
    }
};`,
    neetcode: {
      file: "0286-walls-and-gates.cpp",
      name: "Multi-source BFS from gates",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "Both enqueue every gate and assign distances on first visit. NeetCode stores four direction pairs; the primary uses adjacent entries of one fixed offset array.",
      code: `class Solution {
public:
    void wallsAndGates(vector<vector<int>>& rooms) {
        if (rooms.empty()) return;
        int m = rooms.size();
        int n = rooms[0].size();

        queue<pair<int, int>> q;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (rooms[i][j] == 0) {
                    q.push({i, j});
                }
            }
        }

        while (!q.empty()) {
            int row = q.front().first;
            int col = q.front().second;
            q.pop();

            for (int i = 0; i < 4; i++) {
                int x = row + dirs[i][0];
                int y = col + dirs[i][1];

                if (x < 0 || x >= m || y < 0 || y >= n || rooms[x][y] != INT_MAX) {
                    continue;
                }

                rooms[x][y] = rooms[row][col] + 1;
                q.push({x, y});
            }
        }
    }

private:
    vector<vector<int>> dirs = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
};`,
    },
  },
  "course-schedule": {
    name: "Kahn’s topological sort",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Track the number of unmet prerequisites for each course, taking courses with none left. If the queue empties before all courses are taken, a cycle blocks the remainder.",
    time: "O(V + E)",
    space: "O(V + E)",
    code: `class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> dependents(numCourses);
        vector<int> unmet(numCourses);
        for (const auto& pair : prerequisites) {
            dependents[pair[1]].push_back(pair[0]);
            ++unmet[pair[0]];
        }

        queue<int> ready;
        for (int i = 0; i < numCourses; ++i) {
            if (unmet[i] == 0) ready.push(i);
        }
        int completed = 0;
        while (!ready.empty()) {
            int course = ready.front();
            ready.pop();
            ++completed;
            for (int next : dependents[course]) {
                if (--unmet[next] == 0) ready.push(next);
            }
        }
        return completed == numCourses;
    }
};`,
    neetcode: {
      file: "0207-course-schedule.cpp",
      name: "DFS with prerequisite clearing",
      time: "O(V + E) average",
      space: "O(V + E)",
      comparison: "NeetCode detects cycles on the current DFS path and clears completed prerequisite lists. The primary processes zero-indegree courses iteratively, avoiding recursion and hash lookups.",
      code: `class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        unordered_map<int, vector<int>> m;
        for (int i = 0; i < prerequisites.size(); i++) {
            m[prerequisites[i][0]].push_back(prerequisites[i][1]);
        }

        unordered_set<int> visited;

        for (int course = 0; course < numCourses; course++) {
            if (!dfs(course, m, visited)) {
                return false;
            }
        }
        return true;
    }

private:
    bool dfs(int course, unordered_map<int, vector<int>>& m, unordered_set<int>& visited) {
        if (visited.find(course) != visited.end()) {
            return false;
        }
        if (m[course].empty()) {
            return true;
        }
        visited.insert(course);
        for (int i = 0; i < m[course].size(); i++) {
            int nextCourse = m[course][i];
            if (!dfs(nextCourse, m, visited)) {
                return false;
            }
        }
        m[course].clear();
        visited.erase(course);
        return true;
    }
};`,
    },
  },
  "course-schedule-ii": {
    name: "Kahn’s topological ordering",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Build a topological order by appending each course when its final prerequisite is satisfied. Use the growing result as a queue and discard it if a cycle prevents a complete order.",
    time: "O(V + E)",
    space: "O(V + E)",
    code: `class Solution {
public:
    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> dependents(numCourses);
        vector<int> unmet(numCourses);
        for (const auto& pair : prerequisites) {
            dependents[pair[1]].push_back(pair[0]);
            ++unmet[pair[0]];
        }

        vector<int> order;
        for (int i = 0; i < numCourses; ++i) {
            if (unmet[i] == 0) order.push_back(i);
        }
        for (int i = 0; i < ssize(order); ++i) {
            int course = order[i];
            for (int next : dependents[course]) {
                if (--unmet[next] == 0) order.push_back(next);
            }
        }
        if (order.size() != numCourses) return {};
        return order;
    }
};`,
    neetcode: {
      file: "0210-course-schedule-ii.cpp",
      name: "DFS prerequisite postorder",
      time: "O(V + E) average",
      space: "O(V + E)",
      comparison: "NeetCode records each course after visiting its prerequisites, using sets for active and completed courses. The primary tracks unmet counts and uses the growing output as its queue.",
      code: `class Solution {
public:
    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
        unordered_map<int, vector<int>> m;

        for (int i = 0; i < prerequisites.size(); i++) {
            m[prerequisites[i][0]].push_back(prerequisites[i][1]);
        }
        unordered_set<int> visit;
        unordered_set<int> cycle;

        vector<int> result;
        for (int course = 0; course < numCourses; course++) {
            if (!dfs(course, m, visit, cycle, result)) {
                return {};
            }
        }
        return result;
    }

private:
    bool dfs(int course, unordered_map<int, vector<int>>& m, unordered_set<int>& visit,
        unordered_set<int>& cycle, vector<int>& result) {
        if (cycle.find(course) != cycle.end()) {
            return false;
        }
        if (visit.find(course) != visit.end()) {
            return true;
        }
        cycle.insert(course);
        for (int i = 0; i < m[course].size(); i++) {
            int nextCourse = m[course][i];
            if (!dfs(nextCourse, m, visit, cycle, result)) {
                return false;
            }
        }
        cycle.erase(course);
        visit.insert(course);
        result.push_back(course);
        return true;
    }
};`,
    },
  },
  "redundant-connection": {
    name: "Union-find cycle detection",
    pattern: "Union Find",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Use union-find with path compression and union by size to track connected components. The edge whose endpoints already share a root is the last edge of the unique cycle in input order.",
    time: "O(n · α(n))",
    space: "O(n)",
    code: `class Solution {
public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int n = edges.size();
        vector<int> parent(n + 1), size(n + 1, 1);
        iota(parent.begin(), parent.end(), 0);
        auto root = [&](int node) {
            while (node != parent[node]) {
                parent[node] = parent[parent[node]];
                node = parent[node];
            }
            return node;
        };

        for (const auto& edge : edges) {
            int a = root(edge[0]), b = root(edge[1]);
            if (a == b) return edge;
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
        }
        return {};
    }
};`,
    neetcode: {
      file: "0684-redundant-connection.cpp",
      name: "Union-find cycle detection",
      time: "O(n · α(n))",
      space: "O(n)",
      comparison: "Both use path halving and union by size. NeetCode returns false from a union helper when roots match; the primary returns that edge directly from the scan.",
      code: `class Solution {
public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int n = edges.size();

        vector<int> parents;
        vector<int> ranks;
        for (int i = 0; i < n + 1; i++) {
            parents.push_back(i);
            ranks.push_back(1);

        }

        vector<int> result;
        for (int i = 0; i < n; i++) {
            int n1 = edges[i][0];
            int n2 = edges[i][1];
            if (!doUnion(parents, ranks, n1, n2)) {
                result = {n1, n2};
                break;
            }
        }
        return result;
    }

private:
    int doFind(vector<int>& parents, int n) {
        int p = parents[n];
        while (p != parents[p]) {
            parents[p] = parents[parents[p]];
            p = parents[p];
        }
        return p;
    }

    bool doUnion(vector<int>& parents, vector<int>& ranks, int n1, int n2) {
        int p1 = doFind(parents, n1);
        int p2 = doFind(parents, n2);
        if (p1 == p2) {
            return false;
        }

        if (ranks[p1] > ranks[p2]) {
            parents[p2] = p1;
            ranks[p1] += ranks[p2];
        } else {
            parents[p1] = p2;
            ranks[p2] += ranks[p1];
        }

        return true;
    }
};`,
    },
  },
  "number-of-connected-components-in-an-undirected-graph": {
    name: "Union-find component count",
    pattern: "Union Find",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Start with n singleton components and use union-find to merge the endpoints of each of the e edges. Decrease the count only when two previously distinct components join.",
    time: "O(n + e · α(n))",
    space: "O(n)",
    code: `class Solution {
public:
    int countComponents(int n, vector<vector<int>>& edges) {
        vector<int> parent(n), size(n, 1);
        iota(parent.begin(), parent.end(), 0);
        auto root = [&](int node) {
            while (node != parent[node]) {
                parent[node] = parent[parent[node]];
                node = parent[node];
            }
            return node;
        };

        int components = n;
        for (const auto& edge : edges) {
            int a = root(edge[0]), b = root(edge[1]);
            if (a == b) continue;
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
            --components;
        }
        return components;
    }
};`,
    neetcode: {
      file: "0323-number-of-connected-components-in-an-undirected-graph.cpp",
      name: "Union-find component count",
      time: "O(n + e · α(n))",
      space: "O(n)",
      comparison: "Both start with n components. NeetCode subtracts the union helper’s 0 or 1 result; the primary skips matching roots and decrements only after linking two trees.",
      code: `class Solution {
public:
    int countComponents(int n, vector<vector<int>>& edges) {
        vector<int> parents;
        vector<int> ranks;
        for (int i = 0; i < n; i++) {
            parents.push_back(i);
            ranks.push_back(1);
        }

        int result = n;
        for (int i = 0; i < edges.size(); i++) {
            int n1 = edges[i][0];
            int n2 = edges[i][1];
            result -= doUnion(parents, ranks, n1, n2);
        }
        return result;
    }

private:
    int doFind(vector<int>& parents, int n) {
        int p = parents[n];
        while (p != parents[p]) {
            parents[p] = parents[parents[p]];
            p = parents[p];
        }
        return p;
    }

    int doUnion(vector<int>& parents, vector<int>& ranks, int n1, int n2) {
        int p1 = doFind(parents, n1);
        int p2 = doFind(parents, n2);
        if (p1 == p2) {
            return 0;
        }

        if (ranks[p1] > ranks[p2]) {
            parents[p2] = p1;
            ranks[p1] += ranks[p2];
        } else {
            parents[p1] = p2;
            ranks[p2] += ranks[p1];
        }

        return 1;
    }
};`,
    },
  },
  "graph-valid-tree": {
    name: "Edge count and BFS connectivity",
    pattern: "Graph",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "A tree on n vertices must have exactly n − 1 edges. With that edge count, reaching every vertex from vertex zero also guarantees there is no cycle.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if (n == 0 || ssize(edges) != n - 1) return false;
        vector<vector<int>> neighbors(n);
        for (const auto& edge : edges) {
            neighbors[edge[0]].push_back(edge[1]);
            neighbors[edge[1]].push_back(edge[0]);
        }

        vector<bool> seen(n);
        queue<int> pending;
        seen[0] = true;
        pending.push(0);
        int reached = 0;
        while (!pending.empty()) {
            int node = pending.front();
            pending.pop();
            ++reached;
            for (int next : neighbors[node]) {
                if (seen[next]) continue;
                seen[next] = true;
                pending.push(next);
            }
        }
        return reached == n;
    }
};`,
    neetcode: {
      file: "0261-graph-valid-tree.cpp",
      name: "Parent-aware cycle DFS",
      time: "O(n + e) for e edges",
      space: "O(n + e)",
      comparison: "NeetCode checks for cycles during DFS and then checks connectivity. The primary rejects any edge count other than n − 1 up front, so connectivity alone suffices.",
      code: `class Solution {
public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if (n == 0) return false;
        vector<vector<int>> adj(n);
        for (int i = 0; i < edges.size(); i++) {
            vector<int> edge = edges[i];
            adj[edge[0]].push_back(edge[1]);
            adj[edge[1]].push_back(edge[0]);
        }

        vector<bool> visited(n);
        if (hasCycle(adj, visited, -1, 0)) {
            return false;
        }

        for (int i = 0; i < visited.size(); i++) {
            if (!visited[i]) {
                return false;
            }
        }
        return true;
    }

private:
    bool hasCycle(vector<vector<int>>& adj, vector<bool>& visited, int parent, int child) {
        if (visited[child]) {
            return true;
        }
        visited[child] = true;

        for (int i = 0; i < adj[child].size(); i++) {
            int curr = adj[child][i];
            if (curr != parent && hasCycle(adj, visited, child, curr)) {
                return true;
            }
        }
        return false;
    }
};`,
    },
  },
  "word-ladder": {
    name: "BFS with letter substitutions",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Use BFS to find the shortest sequence, generating neighbors by changing one letter and removing each discovered word from the dictionary. For n words of length L, each of O(L) substitutions per word takes O(L) to hash.",
    time: "O(n · L²) average",
    space: "O(n · L)",
    code: `class Solution {
public:
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> unused(wordList.begin(), wordList.end());
        if (!unused.contains(endWord)) return 0;
        unused.erase(beginWord);
        queue<string> pending;
        pending.push(beginWord);

        int length = 1;
        while (!pending.empty()) {
            for (int count = pending.size(); count > 0; --count) {
                string word = pending.front();
                pending.pop();
                if (word == endWord) return length;
                for (char& letter : word) {
                    char original = letter;
                    for (char ch = 'a'; ch <= 'z'; ++ch) {
                        if (ch == original) continue;
                        letter = ch;
                        if (unused.erase(word)) pending.push(word);
                    }
                    letter = original;
                }
            }
            ++length;
        }
        return 0;
    }
};`,
    neetcode: {
      file: "0127-word-ladder.cpp",
      name: "BFS with dictionary lookup",
      time: "O(n · L²) average",
      space: "O(n · L)",
      comparison: "Both use BFS over single-letter changes. NeetCode finds each candidate before erasing it; the primary checks the erase count directly and exits early if the target is absent.",
      code: `class Solution {
public:
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> dict;
        for (int i = 0; i < wordList.size(); i++) {
            dict.insert(wordList[i]);
        }

        queue<string> q;
        q.push(beginWord);

        int result = 1;

        while (!q.empty()) {
            int count = q.size();

            for (int i = 0; i < count; i++) {
                string word = q.front();
                q.pop();

                if (word == endWord) {
                    return result;
                }
                dict.erase(word);

                for (int j = 0; j < word.size(); j++) {
                    char c = word[j];
                    for (int k = 0; k < 26; k++) {
                        word[j] = k + 'a';
                        if (dict.find(word) != dict.end()) {
                            q.push(word);
                            dict.erase(word);
                        }
                        word[j] = c;
                    }
                }
            }

            result++;
        }

        return 0;
    }
};`,
    },
  },
};

export default graphs;
