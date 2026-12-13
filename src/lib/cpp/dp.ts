const dp = {
  "reconstruct-itinerary": {
    approach: "Follow the smallest unused destination first, sorting in reverse so each ticket pops off the back. Append airports only when stranded, then reverse the result so a dead end comes last.",
    time: "O(E log E)",
    space: "O(E)",
    code: `class Solution {
public:
    vector<string> findItinerary(vector<vector<string>>& tickets) {
        map<string, vector<string>> flights;
        for (const auto& ticket : tickets)
            flights[ticket[0]].push_back(ticket[1]);
        for (auto& [airport, destinations] : flights)
            sort(destinations.rbegin(), destinations.rend());

        vector<string> path = {"JFK"};
        vector<string> route;
        while (!path.empty()) {
            auto& destinations = flights[path.back()];
            if (destinations.empty()) {
                route.push_back(path.back());
                path.pop_back();
            } else {
                path.push_back(destinations.back());
                destinations.pop_back();
            }
        }
        reverse(route.begin(), route.end());
        return route;
    }
};`,
  },
  "min-cost-to-connect-all-points": {
    approach: "Grow a minimum spanning tree with Prim’s algorithm. Track the cheapest edge from the tree to each unused point and compute Manhattan distances only when a point joins.",
    time: "O(n²)",
    space: "O(n)",
    code: `class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = points.size();
        vector<int> cheapest(n, INT_MAX);
        vector<bool> used(n);
        cheapest[0] = 0;
        int total = 0;

        for (int count = 0; count < n; ++count) {
            int next = -1;
            for (int i = 0; i < n; ++i) {
                if (!used[i] && (next == -1 || cheapest[i] < cheapest[next]))
                    next = i;
            }
            used[next] = true;
            total += cheapest[next];
            for (int i = 0; i < n; ++i) {
                if (used[i]) continue;
                int cost = abs(points[next][0] - points[i][0])
                         + abs(points[next][1] - points[i][1]);
                cheapest[i] = min(cheapest[i], cost);
            }
        }
        return total;
    }
};`,
  },
  "network-delay-time": {
    approach: "Run Dijkstra’s algorithm from k, skipping stale heap entries. The last arrival determines the delay unless a node is unreachable.",
    time: "O((V + E) log V)",
    space: "O(V + E)",
    code: `class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        using Entry = pair<int, int>;
        vector<vector<Entry>> graph(n + 1);
        for (const auto& edge : times)
            graph[edge[0]].push_back({edge[1], edge[2]});

        vector<int> arrival(n + 1, INT_MAX);
        priority_queue<Entry, vector<Entry>, greater<Entry>> pending;
        arrival[k] = 0;
        pending.push({0, k});
        while (!pending.empty()) {
            auto [time, node] = pending.top();
            pending.pop();
            if (time != arrival[node]) continue;
            for (auto [neighbor, weight] : graph[node]) {
                if (time + weight < arrival[neighbor]) {
                    arrival[neighbor] = time + weight;
                    pending.push({arrival[neighbor], neighbor});
                }
            }
        }
        int last = *max_element(arrival.begin() + 1, arrival.end());
        return last == INT_MAX ? -1 : last;
    }
};`,
  },
  "swim-in-rising-water": {
    approach: "Flood outward from the start, always taking the lowest cell on the frontier. The highest elevation removed so far is the minimum water level needed to reach the flooded region.",
    time: "O(n² log n)",
    space: "O(n²)",
    code: `class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = grid.size();
        using Cell = tuple<int, int, int>;
        priority_queue<Cell, vector<Cell>, greater<Cell>> frontier;
        vector<vector<bool>> seen(n, vector<bool>(n));
        frontier.push({grid[0][0], 0, 0});
        seen[0][0] = true;
        int level = 0;
        int step[] = {-1, 0, 1, 0, -1};

        while (!frontier.empty()) {
            auto [height, row, col] = frontier.top();
            frontier.pop();
            level = max(level, height);
            if (row == n - 1 && col == n - 1) return level;
            for (int d = 0; d < 4; ++d) {
                int r = row + step[d], c = col + step[d + 1];
                if (r < 0 || r >= n || c < 0 || c >= n || seen[r][c])
                    continue;
                seen[r][c] = true;
                frontier.push({grid[r][c], r, c});
            }
        }
        return -1;
    }
};`,
  },
  "alien-dictionary": {
    approach: "Only the first mismatch between neighboring words imposes a letter order; reject a longer word before its prefix. Topologically sort all present letters, rejecting cycles (N total characters, A alphabet size).",
    time: "O(N + A²)",
    space: "O(A²)",
    code: `class Solution {
public:
    string alienOrder(vector<string>& words) {
        bool edge[26][26] = {};
        bool present[26] = {};
        int indegree[26] = {};
        for (const auto& word : words)
            for (char ch : word) present[ch - 'a'] = true;

        for (int i = 1; i < words.size(); ++i) {
            const auto& a = words[i - 1];
            const auto& b = words[i];
            int j = 0;
            while (j < a.size() && j < b.size() && a[j] == b[j]) ++j;
            if (j == b.size() && a.size() > b.size()) return "";
            if (j == a.size() || j == b.size()) continue;
            int from = a[j] - 'a', to = b[j] - 'a';
            if (!edge[from][to]) {
                edge[from][to] = true;
                ++indegree[to];
            }
        }

        queue<int> ready;
        int letters = 0;
        for (int i = 0; i < 26; ++i) {
            if (!present[i]) continue;
            ++letters;
            if (indegree[i] == 0) ready.push(i);
        }
        string order;
        while (!ready.empty()) {
            int from = ready.front();
            ready.pop();
            order += 'a' + from;
            for (int to = 0; to < 26; ++to) {
                if (edge[from][to] && --indegree[to] == 0)
                    ready.push(to);
            }
        }
        return order.size() == letters ? order : "";
    }
};`,
  },
  "cheapest-flights-within-k-stops": {
    approach: "With k stops the route can use at most k + 1 flights. Relax every flight from the previous round’s prices so a round cannot chain multiple flights.",
    time: "O((k + 1)(V + E))",
    space: "O(V)",
    code: `class Solution {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights,
                          int src, int dst, int k) {
        vector<int> price(n, INT_MAX);
        price[src] = 0;
        for (int round = 0; round <= k; ++round) {
            vector<int> next = price;
            for (const auto& flight : flights) {
                int from = flight[0], to = flight[1], fare = flight[2];
                if (price[from] != INT_MAX)
                    next[to] = min(next[to], price[from] + fare);
            }
            price.swap(next);
        }
        return price[dst] == INT_MAX ? -1 : price[dst];
    }
};`,
  },
  "climbing-stairs": {
    approach: "Every climb ends with a one-step or two-step move. Add the counts for those two starting positions, keeping only the last two counts.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int climbStairs(int n) {
        int twoBack = 1, oneBack = 1;
        for (int step = 2; step <= n; ++step) {
            int ways = oneBack + twoBack;
            twoBack = oneBack;
            oneBack = ways;
        }
        return oneBack;
    }
};`,
  },
  "min-cost-climbing-stairs": {
    approach: "Reaching either starting step is free. For each later step, choose the cheaper of reaching and paying for one of the two steps below it.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        int twoBack = 0, oneBack = 0;
        for (int step = 2; step <= cost.size(); ++step) {
            int best = min(oneBack + cost[step - 1], twoBack + cost[step - 2]);
            twoBack = oneBack;
            oneBack = best;
        }
        return oneBack;
    }
};`,
  },
  "house-robber": {
    approach: "At each house, either keep the best total so far or add its cash to the best total from two houses back. Only those two totals are needed.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int twoBack = 0, oneBack = 0;
        for (int cash : nums) {
            int best = max(oneBack, twoBack + cash);
            twoBack = oneBack;
            oneBack = best;
        }
        return oneBack;
    }
};`,
  },
  "house-robber-ii": {
    approach: "The first and last houses are neighbors, so every valid plan skips at least one of them. Solve the two resulting linear ranges and take the better total.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int n = nums.size();
        if (n == 1) return nums[0];
        auto robRange = [&](int begin, int end) {
            int twoBack = 0, oneBack = 0;
            for (int i = begin; i < end; ++i) {
                int best = max(oneBack, twoBack + nums[i]);
                twoBack = oneBack;
                oneBack = best;
            }
            return oneBack;
        };
        return max(robRange(0, n - 1), robRange(1, n));
    }
};`,
  },
  "longest-palindromic-substring": {
    approach: "Expand around each character and each gap to cover odd and even palindromes. Save the best boundaries and copy the substring only once.",
    time: "O(n²)",
    space: "O(1)",
    code: `class Solution {
public:
    string longestPalindrome(string s) {
        int n = s.size(), start = 0, longest = 0;
        auto expand = [&](int left, int right) {
            while (left >= 0 && right < n && s[left] == s[right]) {
                --left;
                ++right;
            }
            int length = right - left - 1;
            if (length > longest) {
                start = left + 1;
                longest = length;
            }
        };
        for (int i = 0; i < n; ++i) {
            expand(i, i);
            expand(i, i + 1);
        }
        return s.substr(start, longest);
    }
};`,
  },
  "palindromic-substrings": {
    approach: "Each palindromic occurrence has a unique center and radius. Count every successful expansion from both character centers and gaps.",
    time: "O(n²)",
    space: "O(1)",
    code: `class Solution {
public:
    int countSubstrings(string s) {
        int n = s.size(), total = 0;
        for (int i = 0; i < n; ++i) {
            for (int gap = 0; gap <= 1; ++gap) {
                int left = i, right = i + gap;
                while (left >= 0 && right < n && s[left] == s[right]) {
                    ++total;
                    --left;
                    ++right;
                }
            }
        }
        return total;
    }
};`,
  },
  "decode-ways": {
    approach: "Extend a decoded prefix with a nonzero digit or a pair from 10 through 26. A zero cannot stand alone, so only a valid pair can rescue it.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int numDecodings(string s) {
        int twoBack = 0, oneBack = 1;
        for (int i = 0; i < s.size(); ++i) {
            long long ways = s[i] == '0' ? 0 : oneBack;
            if (i > 0 && (s[i - 1] == '1' || (s[i - 1] == '2' && s[i] <= '6')))
                ways += twoBack;
            if (ways == 0) return 0;
            twoBack = oneBack;
            oneBack = min<long long>(ways, INT_MAX);
        }
        return oneBack;
    }
};`,
  },
  "coin-change": {
    approach: "Try each of the n denominations as the last coin for every subtotal up to A, the requested amount. A + 1 is larger than any feasible coin count and marks unreachable totals.",
    time: "O(nA)",
    space: "O(A)",
    code: `class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> fewest(amount + 1, amount + 1);
        fewest[0] = 0;
        for (int sum = 1; sum <= amount; ++sum) {
            for (int coin : coins) {
                if (coin <= sum)
                    fewest[sum] = min(fewest[sum], fewest[sum - coin] + 1);
            }
        }
        return fewest[amount] > amount ? -1 : fewest[amount];
    }
};`,
  },
  "maximum-product-subarray": {
    approach: "Track both extreme products ending at the current index because a negative factor swaps their roles. Each number can also start a new subarray.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxProduct(vector<int>& nums) {
        long long high = 1, low = 1, best = nums[0];
        for (long long x : nums) {
            if (x < 0) swap(high, low);
            high = max(x, high * x);
            low = min(x, low * x);
            // A lower product cannot turn positive within the int answer bound.
            low = max<long long>(low, INT_MIN);
            best = max(best, high);
        }
        return best;
    }
};`,
  },
  "word-break": {
    approach: "From each reachable prefix, test which dictionary words can extend it without allocating substrings. With D total dictionary characters, each starting position costs at most O(D).",
    time: "O(nD)",
    space: "O(n)",
    code: `class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        int n = s.size();
        vector<bool> reachable(n + 1);
        reachable[0] = true;
        for (int i = 0; i < n; ++i) {
            if (!reachable[i]) continue;
            for (const auto& word : wordDict) {
                if (s.compare(i, word.size(), word) == 0)
                    reachable[i + word.size()] = true;
            }
        }
        return reachable[n];
    }
};`,
  },
  "longest-increasing-subsequence": {
    approach: "Keep the smallest possible tail for every subsequence length. Replace the first tail at least as large as the new value, so equal values never extend a strictly increasing sequence.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        vector<int> tails;
        for (int x : nums) {
            auto pos = lower_bound(tails.begin(), tails.end(), x);
            if (pos == tails.end())
                tails.push_back(x);
            else
                *pos = x;
        }
        return tails.size();
    }
};`,
  },
  "partition-equal-subset-sum": {
    approach: "An even total S can be split equally exactly when a subset sums to S / 2. Update sums in descending order so each number is used at most once.",
    time: "O(nS)",
    space: "O(S)",
    code: `class Solution {
public:
    bool canPartition(vector<int>& nums) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        if (total % 2 != 0) return false;
        int target = total / 2;
        vector<bool> possible(target + 1);
        possible[0] = true;
        for (int x : nums) {
            for (int sum = target; sum >= x; --sum)
                possible[sum] = possible[sum] || possible[sum - x];
            if (possible[target]) return true;
        }
        return possible[target];
    }
};`,
  },
  "unique-paths": {
    approach: "Each cell receives paths from above and from the left. A single row holds both counts during a left-to-right sweep, and the shorter dimension minimizes storage.",
    time: "O(mn)",
    space: "O(min(m, n))",
    code: `class Solution {
public:
    int uniquePaths(int m, int n) {
        if (n > m) swap(m, n);
        vector<int> paths(n, 1);
        for (int row = 1; row < m; ++row) {
            for (int col = 1; col < n; ++col)
                paths[col] += paths[col - 1];
        }
        return paths.back();
    }
};`,
  },
  "longest-common-subsequence": {
    approach: "Matching characters extend the previous diagonal prefix by one; otherwise skip one character from either string. Save the diagonal before overwriting each entry of the shorter row.",
    time: "O(mn)",
    space: "O(min(m, n))",
    code: `class Solution {
public:
    int longestCommonSubsequence(string a, string b) {
        if (a.size() < b.size()) a.swap(b);
        vector<int> length(b.size() + 1);
        for (char ch : a) {
            int diagonal = 0;
            for (int j = 1; j <= b.size(); ++j) {
                int above = length[j];
                if (ch == b[j - 1])
                    length[j] = diagonal + 1;
                else
                    length[j] = max(above, length[j - 1]);
                diagonal = above;
            }
        }
        return length.back();
    }
};`,
  },
  "best-time-to-buy-and-sell-stock-with-cooldown": {
    approach: "Track profits for holding a share, selling today, or resting without a share. Buy only from yesterday’s resting state to enforce the cooldown.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = -prices[0], sold = 0, rest = 0;
        for (int i = 1; i < prices.size(); ++i) {
            int sellToday = hold + prices[i];
            hold = max(hold, rest - prices[i]);
            rest = max(rest, sold);
            sold = sellToday;
        }
        return max(rest, sold);
    }
};`,
  },
  "coin-change-ii": {
    approach: "Process each of the n denominations once, scanning subtotals upward to A so a coin can be reused without counting permutations. Cap intermediate counts because only the final answer is guaranteed to fit in an int.",
    time: "O(nA)",
    space: "O(A)",
    code: `class Solution {
public:
    int change(int amount, vector<int>& coins) {
        vector<long long> ways(amount + 1);
        ways[0] = 1;
        for (int coin : coins) {
            for (int sum = coin; sum <= amount; ++sum) {
                ways[sum] = min<long long>(INT_MAX, ways[sum] + ways[sum - coin]);
            }
        }
        return ways[amount];
    }
};`,
  },
  "target-sum": {
    approach: "For total S, the numbers assigned a minus sign must sum to T = (S − target) / 2. Count those subsets in descending sum order, letting each zero double every count.",
    time: "O(n(T + 1))",
    space: "O(T + 1)",
    code: `class Solution {
public:
    int findTargetSumWays(vector<int>& nums, int target) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        if (abs(target) > total || (total - target) % 2 != 0) return 0;
        int required = (total - target) / 2;
        vector<int> ways(required + 1);
        ways[0] = 1;
        for (int x : nums) {
            for (int sum = required; sum >= x; --sum)
                ways[sum] += ways[sum - x];
        }
        return ways[required];
    }
};`,
  },
  "interleaving-string": {
    approach: "After taking i and j characters from the two inputs, the target prefix must have length i + j. Extend a valid prefix from above or the left when its next character matches.",
    time: "O((m + 1)(n + 1))",
    space: "O(min(m, n) + 1)",
    code: `class Solution {
public:
    bool isInterleave(string a, string b, string target) {
        if (a.size() + b.size() != target.size()) return false;
        if (a.size() < b.size()) a.swap(b);
        vector<bool> valid(b.size() + 1);
        valid[0] = true;
        for (int i = 0; i <= a.size(); ++i) {
            for (int j = 0; j <= b.size(); ++j) {
                if (i == 0 && j == 0) continue;
                char needed = target[i + j - 1];
                bool fromA = i > 0 && valid[j] && a[i - 1] == needed;
                bool fromB = j > 0 && valid[j - 1] && b[j - 1] == needed;
                valid[j] = fromA || fromB;
            }
        }
        return valid.back();
    }
};`,
  },
  "longest-increasing-path-in-a-matrix": {
    approach: "Direct edges from smaller cells to larger neighbors, forming an acyclic graph. Remove cells with no smaller predecessors in layers; the last layer number is the longest path length.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {
        int m = matrix.size(), n = matrix[0].size();
        int step[] = {-1, 0, 1, 0, -1};
        vector<vector<int>> smaller(m, vector<int>(n));
        queue<pair<int, int>> ready;
        for (int row = 0; row < m; ++row) {
            for (int col = 0; col < n; ++col) {
                for (int d = 0; d < 4; ++d) {
                    int r = row + step[d], c = col + step[d + 1];
                    if (r < 0 || r >= m || c < 0 || c >= n) continue;
                    if (matrix[r][c] < matrix[row][col]) ++smaller[row][col];
                }
                if (smaller[row][col] == 0) ready.push({row, col});
            }
        }

        int layers = 0;
        while (!ready.empty()) {
            ++layers;
            for (int count = ready.size(); count > 0; --count) {
                auto [row, col] = ready.front();
                ready.pop();
                for (int d = 0; d < 4; ++d) {
                    int r = row + step[d], c = col + step[d + 1];
                    if (r < 0 || r >= m || c < 0 || c >= n) continue;
                    if (matrix[r][c] > matrix[row][col] && --smaller[r][c] == 0)
                        ready.push({r, c});
                }
            }
        }
        return layers;
    }
};`,
  },
  "distinct-subsequences": {
    approach: "Count ways to form each prefix of the n-character target from the m-character source. Scan backward on a match so each source character is used only once, capping counts at the guaranteed answer limit.",
    time: "O(mn)",
    space: "O(n)",
    code: `class Solution {
public:
    int numDistinct(string s, string t) {
        if (t.size() > s.size()) return 0;
        vector<long long> ways(t.size() + 1);
        ways[0] = 1;
        for (char ch : s) {
            for (int j = t.size(); j > 0; --j) {
                if (ch == t[j - 1])
                    ways[j] = min<long long>(INT_MAX, ways[j] + ways[j - 1]);
            }
        }
        return ways.back();
    }
};`,
  },
  "edit-distance": {
    approach: "Matching characters cost nothing beyond the diagonal prefix. Otherwise add one to the cheapest deletion, insertion, or replacement, keeping only one row and the previous diagonal.",
    time: "O((m + 1)(n + 1))",
    space: "O(min(m, n) + 1)",
    code: `class Solution {
public:
    int minDistance(string a, string b) {
        if (a.size() < b.size()) a.swap(b);
        vector<int> cost(b.size() + 1);
        iota(cost.begin(), cost.end(), 0);
        for (int i = 1; i <= a.size(); ++i) {
            int diagonal = cost[0];
            cost[0] = i;
            for (int j = 1; j <= b.size(); ++j) {
                int above = cost[j];
                if (a[i - 1] == b[j - 1])
                    cost[j] = diagonal;
                else
                    cost[j] = 1 + min({above, cost[j - 1], diagonal});
                diagonal = above;
            }
        }
        return cost.back();
    }
};`,
  },
  "burst-balloons": {
    approach: "Choose the last balloon to burst inside each open interval, so its two surviving neighbors are known. The intervals on either side are independent and can be solved from shortest to longest.",
    time: "O(n³)",
    space: "O(n²)",
    code: `class Solution {
public:
    int maxCoins(vector<int>& nums) {
        int n = nums.size();
        vector<int> value(n + 2, 1);
        copy(nums.begin(), nums.end(), value.begin() + 1);
        vector<vector<int>> best(n + 2, vector<int>(n + 2));

        for (int width = 2; width <= n + 1; ++width) {
            for (int left = 0; left + width <= n + 1; ++left) {
                int right = left + width;
                for (int last = left + 1; last < right; ++last) {
                    int gain = value[left] * value[last] * value[right];
                    int score = best[left][last] + gain + best[last][right];
                    best[left][right] = max(best[left][right], score);
                }
            }
        }
        return best[0][n + 1];
    }
};`,
  },
  "regular-expression-matching": {
    approach: "Match text and pattern prefixes, using the diagonal for a literal or dot. For a star, either skip its entire pair or consume one matching character while keeping the pair available.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    bool isMatch(string s, string p) {
        int m = s.size(), n = p.size();
        vector<vector<bool>> match(m + 1, vector<bool>(n + 1));
        match[0][0] = true;
        for (int j = 2; j <= n; ++j) {
            if (p[j - 1] == '*') match[0][j] = match[0][j - 2];
        }

        for (int i = 1; i <= m; ++i) {
            auto accepts = [&](char token) {
                return token == '.' || token == s[i - 1];
            };
            for (int j = 1; j <= n; ++j) {
                if (p[j - 1] == '*') {
                    if (j < 2) return false;
                    match[i][j] = match[i][j - 2]
                               || (accepts(p[j - 2]) && match[i - 1][j]);
                } else {
                    match[i][j] = accepts(p[j - 1]) && match[i - 1][j - 1];
                }
            }
        }
        return match[m][n];
    }
};`,
  },
};

export default dp;
