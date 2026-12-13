const graphs = {
  "kth-largest-element-in-a-stream": {
    name: "Min-heap of size k",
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
    alternative: {
      name: "Sorted top-k vector",
      time: "O(nk) to build, O(k) per add",
      space: "O(k)",
      tradeoff: "A sorted vector is easy to inspect for small k, but shifting entries is linear. The heap keeps updates logarithmic.",
      code: `class KthLargest {
    int limit;
    vector<int> best;

public:
    KthLargest(int k, vector<int>& nums) : limit(k) {
        for (int value : nums) add(value);
    }

    int add(int val) {
        auto pos = lower_bound(best.begin(), best.end(), val, greater<int>());
        best.insert(pos, val);
        if (best.size() > limit) best.pop_back();
        return best.back();
    }
};`,
    },
  },
  "last-stone-weight": {
    name: "Max-heap simulation",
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
    alternative: {
      name: "Repeated maximum scans",
      time: "O(n²)",
      space: "O(1)",
      tradeoff: "Scanning saves heap storage if the input can be modified. Prefer the heap for larger inputs to avoid rescanning every round.",
      code: `class Solution {
public:
    int lastStoneWeight(vector<int>& stones) {
        auto removeLargest = [&]() {
            auto pos = max_element(stones.begin(), stones.end());
            int weight = *pos;
            *pos = stones.back();
            stones.pop_back();
            return weight;
        };
        while (stones.size() > 1) {
            int heavy = removeLargest();
            int light = removeLargest();
            if (heavy != light) stones.push_back(heavy - light);
        }
        return stones.empty() ? 0 : stones.front();
    }
};`,
    },
  },
  "k-closest-points-to-origin": {
    name: "Max-heap of size k",
    approach: "Compare squared distances to avoid square roots. Evict the farthest point whenever the max-heap grows beyond k, leaving exactly the k closest.",
    time: "O(n log k)",
    space: "O(k)",
    code: `class Solution {
public:
    vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
        priority_queue<pair<long long, int>> closest;
        for (int i = 0; i < points.size(); ++i) {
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
    alternative: {
      name: "Sort by squared distance",
      time: "O(n log n)",
      space: "O(log n) excluding output",
      tradeoff: "Sort if you need the points in distance order and can rearrange the input. The heap avoids sorting discarded points when k is small.",
      code: `class Solution {
public:
    vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {
        auto distanceSquared = [](const vector<int>& point) {
            long long x = point[0], y = point[1];
            return x * x + y * y;
        };
        sort(points.begin(), points.end(), [&](const auto& a, const auto& b) {
            return distanceSquared(a) < distanceSquared(b);
        });
        return vector<vector<int>>(points.begin(), points.begin() + k);
    }
};`,
    },
  },
  "kth-largest-element-in-an-array": {
    name: "Randomized quickselect",
    approach: "Partition the array into values below, equal to and above a random pivot. Keep only the region containing index n − k, stopping immediately if it lies in the equal block.",
    time: "O(n) expected, O(n²) worst case",
    space: "O(1)",
    code: `class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        int target = nums.size() - k;
        int left = 0, right = nums.size() - 1;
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
    alternative: {
      name: "Min-heap of size k",
      time: "O(n log k)",
      space: "O(k)",
      tradeoff: "Quickselect gives expected linear time in place. A heap is simpler for streaming data, preserves the input and avoids quadratic worst cases.",
      code: `class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        priority_queue<int, vector<int>, greater<int>> best;
        for (int value : nums) {
            best.push(value);
            if (best.size() > k) best.pop();
        }
        return best.top();
    }
};`,
    },
  },
  "task-scheduler": {
    name: "Frequency-based slot counting",
    approach: "If the highest frequency is f, its first f − 1 occurrences start blocks of at least n + 1 slots, followed by one final slot per tied task. When other tasks fill all gaps, the answer is simply the task count.",
    time: "O(t) for t tasks",
    space: "O(1)",
    code: `class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        if (tasks.empty()) return 0;
        int counts[26] = {};
        for (char task : tasks) ++counts[task - 'A'];

        int peak = *max_element(begin(counts), end(counts));
        int tied = count(begin(counts), end(counts), peak);
        int slots = (peak - 1) * (n + 1) + tied;
        return max(static_cast<int>(tasks.size()), slots);
    }
};`,
    alternative: {
      name: "Max-heap scheduling in cycles",
      time: "O(t log a) for a task types, O(t) for 26",
      space: "O(a), O(1) for 26 types",
      tradeoff: "Slot counting avoids simulating the schedule. Use the heap if you also need to show which tasks run in each cycle.",
      code: `class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        int counts[26] = {};
        for (char task : tasks) ++counts[task - 'A'];
        priority_queue<pair<int, int>> ready;
        for (int id = 0; id < 26; ++id) {
            if (counts[id]) ready.emplace(counts[id], id);
        }

        int elapsed = 0;
        while (!ready.empty()) {
            vector<pair<int, int>> cooling;
            int used = 0;
            while (used < n + 1 && !ready.empty()) {
                auto [left, id] = ready.top();
                ready.pop();
                if (left > 1) cooling.emplace_back(left - 1, id);
                ++used;
            }
            for (auto task : cooling) ready.push(task);
            elapsed += ready.empty() ? used : n + 1;
        }
        return elapsed;
    }
};`,
    },
  },
  "design-twitter": {
    name: "Heap merge of author timelines",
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
            if (++index < recent.size()) {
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
    alternative: {
      name: "Reverse chronological scan",
      time: "O(p + 1) per feed, O(1) amortized otherwise, on average",
      space: "O(p + u + e)",
      tradeoff: "A global log is a simple baseline, but a sparse feed may scan all p posts. Merging only followed timelines keeps reads independent of unrelated activity.",
      code: `class Twitter {
    vector<pair<int, int>> posts;
    unordered_map<int, unordered_set<int>> following;

public:
    Twitter() = default;

    void postTweet(int userId, int tweetId) {
        posts.emplace_back(userId, tweetId);
    }

    vector<int> getNewsFeed(int userId) {
        vector<int> feed;
        const auto& authors = following[userId];
        for (auto it = posts.rbegin(); it != posts.rend(); ++it) {
            auto [author, id] = *it;
            if (author == userId || authors.count(author)) feed.push_back(id);
            if (feed.size() == 10) break;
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
    },
  },
  "find-median-from-data-stream": {
    name: "Balanced dual heaps",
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
    alternative: {
      name: "Sorted vector insertion",
      time: "O(n) per insertion, O(1) per median",
      space: "O(n)",
      tradeoff: "A sorted vector supports any rank query, but shifting the suffix makes insertions slow. Two heaps need only maintain the middle boundary.",
      code: `class MedianFinder {
    vector<int> values;

public:
    MedianFinder() = default;

    void addNum(int num) {
        auto pos = lower_bound(values.begin(), values.end(), num);
        values.insert(pos, num);
    }

    double findMedian() {
        int n = values.size();
        double left = values[(n - 1) / 2];
        return (left + values[n / 2]) / 2.0;
    }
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
            for (int i = start; i < nums.size(); ++i) {
                path.push_back(nums[i]);
                search(i + 1);
                path.pop_back();
            }
        };
        search(0);
        return result;
    }
};`,
    alternative: {
      name: "Iterative subset doubling",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      tradeoff: "Doubling the result for each value avoids recursion. Backtracking is easier to adapt when some branches can be pruned.",
      code: `class Solution {
public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<vector<int>> result(1);
        for (int value : nums) {
            int count = result.size();
            for (int i = 0; i < count; ++i) {
                auto extended = result[i];
                extended.push_back(value);
                result.push_back(move(extended));
            }
        }
        return result;
    }
};`,
    },
  },
  "combination-sum": {
    name: "Sorted backtracking with reuse",
    approach: "Sort the n candidates so the search can stop when a value exceeds the remainder, and recurse from the same index to allow reuse without reordering. The maximum depth d is the target divided by the smallest candidate, rounded down.",
    time: "O(n log n + (d + 1) · C(n + d, d))",
    space: "O(d + log n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        vector<vector<int>> result;
        vector<int> path;
        function<void(int, int)> search = [&](int start, int remaining) {
            if (remaining == 0) {
                result.push_back(path);
                return;
            }
            for (int i = start; i < candidates.size(); ++i) {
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
    alternative: {
      name: "Take-or-skip recursion",
      time: "O((d + 1) · C(n + d, d))",
      space: "O(n + d) excluding output",
      tradeoff: "Taking or skipping a candidate preserves input order and needs no sorting. Sorted backtracking prunes all oversized choices at once and avoids recursive skips.",
      code: `class Solution {
public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        vector<vector<int>> result;
        vector<int> path;
        function<void(int, int)> search = [&](int i, int remaining) {
            if (remaining == 0) {
                result.push_back(path);
                return;
            }
            if (i == candidates.size()) return;
            if (candidates[i] <= remaining) {
                path.push_back(candidates[i]);
                search(i, remaining - candidates[i]);
                path.pop_back();
            }
            search(i + 1, remaining);
        };
        search(0, target);
        return result;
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
            if (pos == nums.size()) {
                result.push_back(nums);
                return;
            }
            for (int i = pos; i < nums.size(); ++i) {
                swap(nums[pos], nums[i]);
                search(pos + 1);
                swap(nums[pos], nums[i]);
            }
        };
        search(0);
        return result;
    }
};`,
    alternative: {
      name: "Backtracking with used indices",
      time: "O(n · n!)",
      space: "O(n) excluding output",
      tradeoff: "A used array leaves the input untouched throughout the search. Swapping avoids scanning already chosen indices and storing a separate path.",
      code: `class Solution {
public:
    vector<vector<int>> permute(vector<int>& nums) {
        vector<vector<int>> result;
        vector<bool> used(nums.size());
        vector<int> path;
        function<void()> search = [&]() {
            if (path.size() == nums.size()) {
                result.push_back(path);
                return;
            }
            for (int i = 0; i < nums.size(); ++i) {
                if (used[i]) continue;
                used[i] = true;
                path.push_back(nums[i]);
                search();
                path.pop_back();
                used[i] = false;
            }
        };
        search();
        return result;
    }
};`,
    },
  },
  "subsets-ii": {
    name: "Duplicate-skipping backtracking",
    approach: "Sort to group equal values, then skip repeats only among choices at the same depth. A deeper call can still take another copy of the same value.",
    time: "O(n · 2ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        vector<vector<int>> result;
        vector<int> path;
        function<void(int)> search = [&](int start) {
            result.push_back(path);
            for (int i = start; i < nums.size(); ++i) {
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
    alternative: {
      name: "Iterative subset extension",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      tradeoff: "For a repeated value, extend only subsets created by the previous copy. This avoids recursion, but skipping equal siblings is often easier to justify.",
      code: `class Solution {
public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        vector<vector<int>> result(1);
        int previousStart = 0;
        for (int i = 0; i < nums.size(); ++i) {
            bool repeated = i > 0 && nums[i] == nums[i - 1];
            int start = repeated ? previousStart : 0;
            previousStart = result.size();
            for (int j = start; j < previousStart; ++j) {
                auto subset = result[j];
                subset.push_back(nums[i]);
                result.push_back(move(subset));
            }
        }
        return result;
    }
};`,
    },
  },
  "combination-sum-ii": {
    name: "Sorted single-use backtracking",
    approach: "Sort and skip duplicate choices at each depth, advancing past each selected index so it is used only once. Stop the loop as soon as a candidate exceeds the remaining sum.",
    time: "O(n · 2ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<vector<int>> combinationSum2(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        vector<vector<int>> result;
        vector<int> path;
        function<void(int, int)> search = [&](int start, int remaining) {
            if (remaining == 0) {
                result.push_back(path);
                return;
            }
            for (int i = start; i < candidates.size(); ++i) {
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
    alternative: {
      name: "Backtracking by frequency",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      tradeoff: "Grouping equal values lets each call choose how many copies to take, reducing depth for duplicate-heavy inputs. Skipping siblings needs less bookkeeping.",
      code: `class Solution {
public:
    vector<vector<int>> combinationSum2(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        vector<pair<int, int>> groups;
        for (int value : candidates) {
            if (groups.empty() || groups.back().first != value) {
                groups.emplace_back(value, 0);
            }
            ++groups.back().second;
        }

        vector<vector<int>> result;
        vector<int> path;
        function<void(int, int)> search = [&](int i, int remaining) {
            if (remaining == 0) {
                result.push_back(path);
                return;
            }
            if (i == groups.size() || groups[i].first > remaining) return;
            auto [value, count] = groups[i];
            int limit = min(count, remaining / value);
            int before = path.size();
            for (int take = 0; take <= limit; ++take) {
                if (take > 0) path.push_back(value);
                search(i + 1, remaining - take * value);
            }
            path.resize(before);
        };
        search(0, target);
        return result;
    }
};`,
    },
  },
  "word-search": {
    name: "In-place DFS backtracking",
    approach: "Try each cell as the start of the length-L word, temporarily marking matched cells so a path cannot reuse them. Restore the board on return, even when a match succeeds.",
    time: "O(mn · 3ᴸ)",
    space: "O(min(mn, L))",
    code: `class Solution {
public:
    bool exist(vector<vector<char>>& board, string word) {
        if (word.empty()) return true;
        if (board.empty()) return false;
        int rows = board.size(), cols = board[0].size();
        if (word.size() > rows * cols) return false;

        function<bool(int, int, int)> match = [&](int r, int c, int i) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
            if (board[r][c] != word[i]) return false;
            if (i + 1 == word.size()) return true;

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
    alternative: {
      name: "DFS with a visited grid",
      time: "O(mn · 3ᴸ)",
      space: "O(mn)",
      tradeoff: "Keep a separate visited grid when the board is read-only or no safe marker exists. In-place marking saves the extra grid.",
      code: `class Solution {
public:
    bool exist(vector<vector<char>>& board, string word) {
        if (word.empty()) return true;
        if (board.empty()) return false;
        int rows = board.size(), cols = board[0].size();
        if (word.size() > rows * cols) return false;
        vector<vector<bool>> used(rows, vector<bool>(cols));
        int step[] = {-1, 0, 1, 0, -1};
        function<bool(int, int, int)> match = [&](int r, int c, int i) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
            if (used[r][c] || word[i] != board[r][c]) return false;
            if (i + 1 == word.size()) return true;
            used[r][c] = true;
            for (int d = 0; d < 4; ++d) {
                if (match(r + step[d], c + step[d + 1], i + 1)) return true;
            }
            used[r][c] = false;
            return false;
        };
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (match(r, c, 0)) return true;
            }
        }
        return false;
    }
};`,
    },
  },
  "palindrome-partitioning": {
    name: "Palindrome DP and backtracking",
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
    alternative: {
      name: "On-demand two-pointer checks",
      time: "O(n · 2ⁿ)",
      space: "O(n) excluding output",
      tradeoff: "Two pointers save the quadratic table and work well when few cuts are valid. Precomputation avoids rechecking the same substring across many partitions.",
      code: `class Solution {
public:
    vector<vector<string>> partition(string s) {
        auto palindrome = [&](int left, int right) {
            while (left < right) {
                if (s[left++] != s[right--]) return false;
            }
            return true;
        };
        vector<vector<string>> result;
        vector<string> path;
        function<void(int)> search = [&](int start) {
            if (start == s.size()) {
                result.push_back(path);
                return;
            }
            for (int end = start; end < s.size(); ++end) {
                if (!palindrome(start, end)) continue;
                path.push_back(s.substr(start, end - start + 1));
                search(end + 1);
                path.pop_back();
            }
        };
        search(0);
        return result;
    }
};`,
    },
  },
  "letter-combinations-of-a-phone-number": {
    name: "Digit-by-digit backtracking",
    approach: "Fill one position per digit, branching over its keypad letters. Each complete path yields a string of length n, with at most four choices per position.",
    time: "O(n · 4ⁿ)",
    space: "O(n) excluding output",
    code: `class Solution {
public:
    vector<string> letterCombinations(string digits) {
        if (digits.empty()) return {};
        const string keys[] = {"", "", "abc", "def", "ghi", "jkl",
                               "mno", "pqrs", "tuv", "wxyz"};
        vector<string> result;
        string path(digits.size(), ' ');
        function<void(int)> search = [&](int pos) {
            if (pos == digits.size()) {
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
    alternative: {
      name: "Iterative prefix expansion",
      time: "O(n · 4ⁿ)",
      space: "O(n · 4ⁿ) excluding output",
      tradeoff: "Iteration avoids recursion but retains a full layer of unfinished strings. Backtracking reuses a single prefix.",
      code: `class Solution {
public:
    vector<string> letterCombinations(string digits) {
        if (digits.empty()) return {};
        const string keys[] = {"", "", "abc", "def", "ghi", "jkl",
                               "mno", "pqrs", "tuv", "wxyz"};
        vector<string> prefixes = {""};
        for (char digit : digits) {
            vector<string> next;
            for (const string& prefix : prefixes) {
                for (char letter : keys[digit - '0']) {
                    next.push_back(prefix + letter);
                }
            }
            prefixes.swap(next);
        }
        return prefixes;
    }
};`,
    },
  },
  "n-queens": {
    name: "Column and diagonal tracking",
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
    alternative: {
      name: "Bitmask backtracking",
      time: "O(n! + s · n²)",
      space: "O(n) excluding output",
      tradeoff: "Bitmasks enumerate only safe squares when n fits in a machine word. Column and diagonal arrays make conflict checks easier to explain.",
      code: `class Solution {
public:
    vector<vector<string>> solveNQueens(int n) {
        vector<vector<string>> result;
        vector<unsigned> queens(n);
        unsigned all = (1u << n) - 1;
        function<void(int, unsigned, unsigned, unsigned)> place =
            [&](int row, unsigned used, unsigned left, unsigned right) {
                if (row == n) {
                    result.emplace_back(n, string(n, '.'));
                    for (int r = 0; r < n; ++r) {
                        for (int c = 0; c < n; ++c) {
                            if (queens[r] & (1u << c)) result.back()[r][c] = 'Q';
                        }
                    }
                    return;
                }
                unsigned free = all & ~(used | left | right);
                while (free) {
                    unsigned bit = free & -free;
                    free ^= bit;
                    queens[row] = bit;
                    place(row + 1, used | bit, (left | bit) << 1, (right | bit) >> 1);
                }
            };
        place(0, 0, 0, 0);
        return result;
    }
};`,
    },
  },
  "number-of-islands": {
    name: "BFS flood fill",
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
    alternative: {
      name: "Recursive DFS flood fill",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "DFS expresses the flood fill in fewer lines. Prefer an explicit queue for long, winding islands that could overflow the call stack.",
      code: `class Solution {
public:
    int numIslands(vector<vector<char>>& grid) {
        if (grid.empty()) return 0;
        int rows = grid.size(), cols = grid[0].size();
        function<void(int, int)> sink = [&](int r, int c) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return;
            if (grid[r][c] != '1') return;
            grid[r][c] = '0';
            sink(r - 1, c);
            sink(r + 1, c);
            sink(r, c - 1);
            sink(r, c + 1);
        };
        int count = 0;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] != '1') continue;
                ++count;
                sink(r, c);
            }
        }
        return count;
    }
};`,
    },
  },
  "clone-graph": {
    name: "BFS with a clone map",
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
                if (!copies.count(neighbor)) {
                    copies[neighbor] = new Node(neighbor->val);
                    pending.push(neighbor);
                }
                copies[current]->neighbors.push_back(copies[neighbor]);
            }
        }
        return copies[node];
    }
};`,
    alternative: {
      name: "Memoized recursive DFS",
      time: "O(V + E) average",
      space: "O(V) excluding output",
      tradeoff: "Registering the clone before recursion handles cycles with little code. BFS avoids deep recursion on long paths.",
      code: `class Solution {
public:
    Node* cloneGraph(Node* node) {
        unordered_map<Node*, Node*> copies;
        function<Node*(Node*)> clone = [&](Node* current) -> Node* {
            if (!current) return nullptr;
            if (copies.count(current)) return copies.at(current);
            Node* copy = new Node(current->val);
            copies[current] = copy;
            for (Node* neighbor : current->neighbors) {
                copy->neighbors.push_back(clone(neighbor));
            }
            return copy;
        };
        return clone(node);
    }
};`,
    },
  },
  "max-area-of-island": {
    name: "Iterative DFS flood fill",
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
    alternative: {
      name: "Recursive area summation",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "Summing the four recursive calls makes the area formula explicit. An iterative stack is safer when a single island can span the entire grid.",
      code: `class Solution {
public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        if (grid.empty()) return 0;
        int rows = grid.size(), cols = grid[0].size();
        function<int(int, int)> area = [&](int r, int c) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) return 0;
            if (!grid[r][c]) return 0;
            grid[r][c] = 0;
            return 1 + area(r - 1, c) + area(r + 1, c)
                     + area(r, c - 1) + area(r, c + 1);
        };
        int largest = 0;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                largest = max(largest, area(r, c));
            }
        }
        return largest;
    }
};`,
    },
  },
  "pacific-atlantic-water-flow": {
    name: "Reverse multi-source BFS",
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

            int step[] = {-1, 0, 1, 0, -1};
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
    alternative: {
      name: "Reverse DFS with ocean flags",
      time: "O(mn)",
      space: "O(mn) excluding output",
      tradeoff: "DFS can pack both reachability flags into one grid. BFS has the same linear bound without risking a deep recursive path on a plateau.",
      code: `class Solution {
public:
    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        if (heights.empty() || heights[0].empty()) return {};
        int rows = heights.size(), cols = heights[0].size();
        vector<vector<int>> flags(rows, vector<int>(cols));
        int step[] = {-1, 0, 1, 0, -1};
        function<void(int, int, int)> climb = [&](int r, int c, int ocean) {
            if (flags[r][c] & ocean) return;
            flags[r][c] |= ocean;
            for (int d = 0; d < 4; ++d) {
                int x = r + step[d], y = c + step[d + 1];
                if (x < 0 || x >= rows || y < 0 || y >= cols) continue;
                if (heights[x][y] >= heights[r][c]) climb(x, y, ocean);
            }
        };
        for (int r = 0; r < rows; ++r) {
            climb(r, 0, 1);
            climb(r, cols - 1, 2);
        }
        for (int c = 0; c < cols; ++c) {
            climb(0, c, 1);
            climb(rows - 1, c, 2);
        }
        vector<vector<int>> result;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (flags[r][c] == 3) result.push_back({r, c});
            }
        }
        return result;
    }
};`,
    },
  },
  "surrounded-regions": {
    name: "Border-first BFS",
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
    alternative: {
      name: "Union-find with a border node",
      time: "O(mn · α(mn))",
      space: "O(mn)",
      tradeoff: "Union-find is useful for repeated connectivity checks as cells open. For a single board, a border flood fill is simpler and strictly linear.",
      code: `class Solution {
public:
    void solve(vector<vector<char>>& board) {
        if (board.empty()) return;
        int rows = board.size(), cols = board[0].size();
        int border = rows * cols;
        vector<int> parent(border + 1), size(border + 1, 1);
        iota(parent.begin(), parent.end(), 0);
        auto root = [&](int node) {
            while (node != parent[node]) {
                parent[node] = parent[parent[node]];
                node = parent[node];
            }
            return node;
        };
        auto join = [&](int a, int b) {
            a = root(a);
            b = root(b);
            if (a == b) return;
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
        };

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (board[r][c] != 'O') continue;
                int id = r * cols + c;
                if (r == 0 || r == rows - 1 || c == 0 || c == cols - 1) {
                    join(id, border);
                }
                if (r > 0 && board[r - 1][c] == 'O') join(id, id - cols);
                if (c > 0 && board[r][c - 1] == 'O') join(id, id - 1);
            }
        }
        int safe = root(border);
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (root(r * cols + c) != safe) board[r][c] = 'X';
            }
        }
    }
};`,
    },
  },
  "rotting-oranges": {
    name: "Level-order multi-source BFS",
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
        int step[] = {-1, 0, 1, 0, -1};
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
    alternative: {
      name: "In-place timestamp simulation",
      time: "O((mn)²)",
      space: "O(1)",
      tradeoff: "Timestamping saves queue storage but scans the entire grid every minute. Prefer BFS to avoid quadratic time along a winding path.",
      code: `class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        if (grid.empty()) return 0;
        int rows = grid.size(), cols = grid[0].size();
        int step[] = {-1, 0, 1, 0, -1};
        int stamp = 2;
        while (true) {
            bool changed = false;
            for (int r = 0; r < rows; ++r) {
                for (int c = 0; c < cols; ++c) {
                    if (grid[r][c] != stamp) continue;
                    for (int d = 0; d < 4; ++d) {
                        int x = r + step[d], y = c + step[d + 1];
                        if (x < 0 || x >= rows || y < 0 || y >= cols) continue;
                        if (grid[x][y] != 1) continue;
                        grid[x][y] = stamp + 1;
                        changed = true;
                    }
                }
            }
            if (!changed) break;
            ++stamp;
        }
        for (const auto& row : grid) {
            if (find(row.begin(), row.end(), 1) != row.end()) return -1;
        }
        return stamp - 2;
    }
};`,
    },
  },
  "walls-and-gates": {
    name: "Multi-source BFS from gates",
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

        int step[] = {-1, 0, 1, 0, -1};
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
    alternative: {
      name: "Separate BFS per gate",
      time: "O((g + 1) · mn) for g gates",
      space: "O(mn)",
      tradeoff: "Searching from each gate is a useful baseline, but later searches can revisit many rooms. Starting all gates together gives each room its final distance on first visit.",
      code: `class Solution {
public:
    void wallsAndGates(vector<vector<int>>& rooms) {
        if (rooms.empty()) return;
        int rows = rooms.size(), cols = rooms[0].size();
        int step[] = {-1, 0, 1, 0, -1};
        auto expand = [&](int row, int col) {
            queue<pair<int, int>> pending;
            pending.emplace(row, col);
            while (!pending.empty()) {
                auto [r, c] = pending.front();
                pending.pop();
                int distance = rooms[r][c] + 1;
                for (int d = 0; d < 4; ++d) {
                    int x = r + step[d], y = c + step[d + 1];
                    if (x < 0 || x >= rows || y < 0 || y >= cols) continue;
                    if (rooms[x][y] <= distance) continue;
                    rooms[x][y] = distance;
                    pending.emplace(x, y);
                }
            }
        };
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (rooms[r][c] == 0) expand(r, c);
            }
        }
    }
};`,
    },
  },
  "course-schedule": {
    name: "Kahn’s topological sort",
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
    alternative: {
      name: "Three-color DFS",
      time: "O(V + E)",
      space: "O(V + E)",
      tradeoff: "DFS can stop at the first edge back to an active course. Kahn’s algorithm avoids recursion depth limits on long prerequisite chains.",
      code: `class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> required(numCourses);
        for (const auto& edge : prerequisites) {
            required[edge[0]].push_back(edge[1]);
        }
        // 0 = unseen, 1 = active, 2 = complete.
        vector<int> state(numCourses);
        function<bool(int)> visit = [&](int course) {
            if (state[course] == 1) return false;
            if (state[course] == 2) return true;
            state[course] = 1;
            for (int prerequisite : required[course]) {
                if (!visit(prerequisite)) return false;
            }
            state[course] = 2;
            return true;
        };
        for (int i = 0; i < numCourses; ++i) {
            if (!visit(i)) return false;
        }
        return true;
    }
};`,
    },
  },
  "course-schedule-ii": {
    name: "Kahn’s topological ordering",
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
        for (int i = 0; i < order.size(); ++i) {
            int course = order[i];
            for (int next : dependents[course]) {
                if (--unmet[next] == 0) order.push_back(next);
            }
        }
        if (order.size() != numCourses) return {};
        return order;
    }
};`,
    alternative: {
      name: "DFS prerequisite postorder",
      time: "O(V + E)",
      space: "O(V + E)",
      tradeoff: "Following edges from courses to prerequisites makes DFS postorder directly usable. Kahn’s algorithm gives an explicit list of ready courses without recursive calls.",
      code: `class Solution {
public:
    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> required(numCourses);
        for (const auto& edge : prerequisites) {
            required[edge[0]].push_back(edge[1]);
        }
        vector<int> state(numCourses), order;
        function<bool(int)> visit = [&](int course) {
            if (state[course] == 1) return false;
            if (state[course] == 2) return true;
            state[course] = 1;
            for (int prerequisite : required[course]) {
                if (!visit(prerequisite)) return false;
            }
            state[course] = 2;
            order.push_back(course);
            return true;
        };
        for (int i = 0; i < numCourses; ++i) {
            if (!visit(i)) return {};
        }
        return order;
    }
};`,
    },
  },
  "redundant-connection": {
    name: "Union-find cycle detection",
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
    alternative: {
      name: "Leaf pruning",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Peeling leaves exposes the entire cycle in linear time when exactly one cycle exists. Union-find can return the answer in one pass without building adjacency lists.",
      code: `class Solution {
public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int n = edges.size();
        vector<vector<int>> neighbors(n + 1);
        vector<int> degree(n + 1);
        for (const auto& edge : edges) {
            neighbors[edge[0]].push_back(edge[1]);
            neighbors[edge[1]].push_back(edge[0]);
            ++degree[edge[0]];
            ++degree[edge[1]];
        }
        queue<int> leaves;
        for (int i = 1; i <= n; ++i) {
            if (degree[i] == 1) leaves.push(i);
        }
        while (!leaves.empty()) {
            int leaf = leaves.front();
            leaves.pop();
            degree[leaf] = 0;
            for (int next : neighbors[leaf]) {
                if (degree[next] > 0 && --degree[next] == 1) leaves.push(next);
            }
        }
        for (int i = n - 1; i >= 0; --i) {
            if (degree[edges[i][0]] && degree[edges[i][1]]) return edges[i];
        }
        return {};
    }
};`,
    },
  },
  "number-of-connected-components-in-an-undirected-graph": {
    name: "Union-find component count",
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
    alternative: {
      name: "Iterative DFS per component",
      time: "O(n + e)",
      space: "O(n + e)",
      tradeoff: "DFS is linear and can enumerate every vertex in each component. Union-find avoids storing adjacency lists and supports incremental edge additions.",
      code: `class Solution {
public:
    int countComponents(int n, vector<vector<int>>& edges) {
        vector<vector<int>> neighbors(n);
        for (const auto& edge : edges) {
            neighbors[edge[0]].push_back(edge[1]);
            neighbors[edge[1]].push_back(edge[0]);
        }
        vector<bool> seen(n);
        int components = 0;
        for (int start = 0; start < n; ++start) {
            if (seen[start]) continue;
            ++components;
            stack<int> pending;
            pending.push(start);
            seen[start] = true;
            while (!pending.empty()) {
                int node = pending.top();
                pending.pop();
                for (int next : neighbors[node]) {
                    if (seen[next]) continue;
                    seen[next] = true;
                    pending.push(next);
                }
            }
        }
        return components;
    }
};`,
    },
  },
  "graph-valid-tree": {
    name: "Edge count and BFS connectivity",
    approach: "A tree on n vertices must have exactly n − 1 edges. With that edge count, reaching every vertex from vertex zero also guarantees there is no cycle.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if (n == 0 || edges.size() != n - 1) return false;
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
    alternative: {
      name: "Edge count and union-find",
      time: "O(n · α(n))",
      space: "O(n)",
      tradeoff: "Union-find can reject a cycle as edges arrive without storing neighbors. BFS gives a direct proof of connectivity in linear time.",
      code: `class Solution {
public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if (n == 0 || edges.size() != n - 1) return false;
        vector<int> parent(n), size(n, 1);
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
            if (a == b) return false;
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
        }
        return true;
    }
};`,
    },
  },
  "word-ladder": {
    name: "BFS with letter substitutions",
    approach: "Use BFS to find the shortest sequence, generating neighbors by changing one letter and removing each discovered word from the dictionary. For n words of length L, each of O(L) substitutions per word takes O(L) to hash.",
    time: "O(n · L²) average",
    space: "O(n · L)",
    code: `class Solution {
public:
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> unused(wordList.begin(), wordList.end());
        if (!unused.count(endWord)) return 0;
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
    alternative: {
      name: "Bidirectional BFS",
      time: "O(n · L²) average",
      space: "O(n · L)",
      tradeoff: "Expanding the smaller frontier often examines fewer words on long ladders. One-way BFS has the same worst-case search size and simpler distance tracking.",
      code: `class Solution {
public:
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> unused(wordList.begin(), wordList.end());
        if (!unused.count(endWord)) return 0;
        if (beginWord == endWord) return 1;
        unordered_set<string> front{beginWord}, back{endWord};
        unused.erase(beginWord);
        unused.erase(endWord);
        int length = 1;

        while (!front.empty() && !back.empty()) {
            if (front.size() > back.size()) front.swap(back);
            unordered_set<string> next;
            for (string word : front) {
                for (char& letter : word) {
                    char original = letter;
                    for (char ch = 'a'; ch <= 'z'; ++ch) {
                        if (ch == original) continue;
                        letter = ch;
                        if (back.count(word)) return length + 1;
                        if (unused.erase(word)) next.insert(word);
                    }
                    letter = original;
                }
            }
            front.swap(next);
            ++length;
        }
        return 0;
    }
};`,
    },
  },
};

export default graphs;
