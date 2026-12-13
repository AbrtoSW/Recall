const dp = {
  "reconstruct-itinerary": {
    name: "Iterative Hierholzer traversal",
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
    alternative: {
      name: "Recursive Hierholzer with heaps",
      time: "O(E log E)",
      space: "O(E)",
      tradeoff: "Sorted vectors make each destination pop constant time and avoid deep recursion. Min-heaps are convenient if tickets arrive incrementally before traversal.",
      code: `class Solution {
public:
    vector<string> findItinerary(vector<vector<string>>& tickets) {
        using Destinations = priority_queue<string, vector<string>, greater<string>>;
        map<string, Destinations> flights;
        for (const auto& ticket : tickets)
            flights[ticket[0]].push(ticket[1]);

        vector<string> route;
        function<void(string)> visit = [&](string airport) {
            auto& outgoing = flights[airport];
            while (!outgoing.empty()) {
                string next = outgoing.top();
                outgoing.pop();
                visit(next);
            }
            route.push_back(airport);
        };
        visit("JFK");
        reverse(route.begin(), route.end());
        return route;
    }
};`,
    },
  },
  "min-cost-to-connect-all-points": {
    name: "Dense Prim’s algorithm",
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
    alternative: {
      name: "Kruskal with union-find",
      time: "O(n² log n)",
      space: "O(n²)",
      tradeoff: "Prim avoids storing and sorting every pair of points. Kruskal is more attractive when a sparse edge list is already available.",
      code: `class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = points.size();
        vector<tuple<int, int, int>> edges;
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < i; ++j) {
                int cost = abs(points[i][0] - points[j][0])
                         + abs(points[i][1] - points[j][1]);
                edges.emplace_back(cost, i, j);
            }
        }
        sort(edges.begin(), edges.end());
        vector<int> parent(n), size(n, 1);
        iota(parent.begin(), parent.end(), 0);
        auto root = [&](int x) {
            while (parent[x] != x) {
                parent[x] = parent[parent[x]];
                x = parent[x];
            }
            return x;
        };

        int total = 0;
        for (auto [cost, u, v] : edges) {
            int a = root(u), b = root(v);
            if (a == b) continue;
            if (size[a] < size[b]) swap(a, b);
            parent[b] = a;
            size[a] += size[b];
            total += cost;
            if (size[a] == n) break;
        }
        return total;
    }
};`,
    },
  },
  "network-delay-time": {
    name: "Dijkstra with a min-heap",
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
    alternative: {
      name: "Bellman–Ford",
      time: "O(VE)",
      space: "O(V)",
      tradeoff: "Nonnegative delays favor Dijkstra on sparse graphs. Bellman–Ford scans the supplied edges directly, saving storage at the cost of repeated passes.",
      code: `class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        vector<int> delay(n + 1, INT_MAX);
        delay[k] = 0;
        for (int pass = 1; pass < n; ++pass) {
            bool changed = false;
            for (const auto& edge : times) {
                int from = edge[0], to = edge[1], weight = edge[2];
                if (delay[from] == INT_MAX) continue;
                if (delay[from] + weight < delay[to]) {
                    delay[to] = delay[from] + weight;
                    changed = true;
                }
            }
            if (!changed) break;
        }
        int last = *max_element(delay.begin() + 1, delay.end());
        return last == INT_MAX ? -1 : last;
    }
};`,
    },
  },
  "swim-in-rising-water": {
    name: "Min-heap flood fill",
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
    alternative: {
      name: "Binary search with BFS",
      time: "O(n² log n)",
      space: "O(n²)",
      tradeoff: "The heap visits each cell at most once. Binary search repeats BFS but makes correctness easy to explain: raising the water never breaks a path.",
      code: `class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = grid.size();
        int step[] = {-1, 0, 1, 0, -1};
        auto reachable = [&](int level) {
            queue<pair<int, int>> pending;
            vector<vector<bool>> seen(n, vector<bool>(n));
            pending.push({0, 0});
            seen[0][0] = true;
            while (!pending.empty()) {
                auto [row, col] = pending.front();
                pending.pop();
                if (row == n - 1 && col == n - 1) return true;
                for (int d = 0; d < 4; ++d) {
                    int r = row + step[d], c = col + step[d + 1];
                    if (r < 0 || c < 0 || r >= n || c >= n) continue;
                    if (seen[r][c] || grid[r][c] > level) continue;
                    seen[r][c] = true;
                    pending.push({r, c});
                }
            }
            return false;
        };

        int low = max(grid[0][0], grid[n - 1][n - 1]);
        int high = n * n - 1;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (reachable(mid)) high = mid;
            else low = mid + 1;
        }
        return low;
    }
};`,
    },
  },
  "alien-dictionary": {
    name: "Kahn’s topological sort",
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
    alternative: {
      name: "Three-color DFS",
      time: "O(N + A)",
      space: "O(A + E)",
      tradeoff: "The fixed alphabet makes Kahn’s edge deduplication cheap. DFS with adjacency lists scales to sparse constraints, storing E first-mismatch edges including repeats.",
      code: `class Solution {
public:
    string alienOrder(vector<string>& words) {
        vector<vector<int>> after(26);
        vector<bool> present(26);
        for (const auto& word : words)
            for (char ch : word) present[ch - 'a'] = true;

        for (int i = 1; i < words.size(); ++i) {
            const string& a = words[i - 1];
            const string& b = words[i];
            int j = 0;
            while (j < min(a.size(), b.size()) && a[j] == b[j]) ++j;
            if (j == b.size() && a.size() > b.size()) return "";
            if (j < min(a.size(), b.size()))
                after[a[j] - 'a'].push_back(b[j] - 'a');
        }

        vector<int> color(26);
        string order;
        function<bool(int)> visit = [&](int u) {
            if (color[u] == 1) return false;
            if (color[u] == 2) return true;
            color[u] = 1;
            for (int v : after[u])
                if (!visit(v)) return false;
            color[u] = 2;
            order += 'a' + u;
            return true;
        };
        for (int u = 0; u < 26; ++u)
            if (present[u] && !visit(u)) return "";
        reverse(order.begin(), order.end());
        return order;
    }
};`,
    },
  },
  "cheapest-flights-within-k-stops": {
    name: "Bounded Bellman–Ford",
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
    alternative: {
      name: "Memoized flight search",
      time: "O((k + 1)(V + E))",
      space: "O((k + 1)V + E)",
      tradeoff: "Bounded relaxation needs only two price arrays. Memoization stores a separate answer for each city and flight budget but explores only reachable states.",
      code: `class Solution {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights,
                          int src, int dst, int k) {
        vector<vector<pair<int, int>>> graph(n);
        for (const auto& flight : flights)
            graph[flight[0]].push_back({flight[1], flight[2]});
        vector<vector<int>> memo(n, vector<int>(k + 2, -1));
        function<int(int, int)> cost = [&](int city, int left) {
            if (city == dst) return 0;
            if (left == 0) return INT_MAX;
            int& best = memo[city][left];
            if (best != -1) return best;
            best = INT_MAX;
            for (auto [next, fare] : graph[city]) {
                int rest = cost(next, left - 1);
                if (rest != INT_MAX) best = min(best, fare + rest);
            }
            return best;
        };
        int answer = cost(src, k + 1);
        return answer == INT_MAX ? -1 : answer;
    }
};`,
    },
  },
  "climbing-stairs": {
    name: "Rolling Fibonacci DP",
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
    alternative: {
      name: "Bottom-up DP table",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Two counters suffice for a single answer. A table is useful if you also need counts for many smaller staircases.",
      code: `class Solution {
public:
    int climbStairs(int n) {
        vector<int> ways(n + 1, 1);
        for (int i = 2; i <= n; ++i)
            ways[i] = ways[i - 1] + ways[i - 2];
        return ways[n];
    }
};`,
    },
  },
  "min-cost-climbing-stairs": {
    name: "Rolling cost DP",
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
    alternative: {
      name: "Memoized suffix costs",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Rolling costs avoid the cache and call stack. Recursion makes the decision to pay here and jump one or two steps explicit.",
      code: `class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        vector<int> memo(cost.size(), -1);
        function<int(int)> climb = [&](int i) {
            if (i >= cost.size()) return 0;
            if (memo[i] == -1)
                memo[i] = cost[i] + min(climb(i + 1), climb(i + 2));
            return memo[i];
        };
        return min(climb(0), climb(1));
    }
};`,
    },
  },
  "house-robber": {
    name: "Rolling take-or-skip DP",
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
    alternative: {
      name: "Prefix DP table",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Rolling totals are enough for the payout. Keep all prefix totals if a follow-up asks which houses were chosen.",
      code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int n = nums.size();
        vector<int> best(n + 1);
        for (int i = 1; i <= n; ++i) {
            int take = nums[i - 1] + (i >= 2 ? best[i - 2] : 0);
            best[i] = max(best[i - 1], take);
        }
        return best[n];
    }
};`,
    },
  },
  "house-robber-ii": {
    name: "Two linear DP passes",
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
    alternative: {
      name: "Memoized first-house decision",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Two linear ranges reuse the basic robber solution with constant space. Memoizing whether the first house was robbed models the circular constraint directly.",
      code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int n = nums.size();
        vector<vector<int>> memo(n, vector<int>(2, -1));
        function<int(int, bool)> best = [&](int i, bool tookFirst) {
            if (i >= n || (i == n - 1 && tookFirst)) return 0;
            int& answer = memo[i][tookFirst];
            if (answer != -1) return answer;
            int take = nums[i] + best(i + 2, tookFirst || i == 0);
            answer = max(take, best(i + 1, tookFirst));
            return answer;
        };
        return best(0, false);
    }
};`,
    },
  },
  "longest-palindromic-substring": {
    name: "Expand around centers",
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
    alternative: {
      name: "Manacher’s algorithm",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Center expansion is simpler to derive and needs no array. Use Manacher for a linear-time requirement: mirrored radii avoid repeating known matches.",
      code: `class Solution {
public:
    string longestPalindrome(string s) {
        string text = "#";
        for (char ch : s) {
            text += ch;
            text += '#';
        }
        int n = text.size();
        vector<int> radius(n);
        int center = 0, right = 0, best = 0;
        for (int i = 0; i < n; ++i) {
            if (i < right)
                radius[i] = min(right - i, radius[2 * center - i]);
            int leftEdge = i - radius[i] - 1;
            int rightEdge = i + radius[i] + 1;
            while (leftEdge >= 0 && rightEdge < n &&
                   text[leftEdge] == text[rightEdge]) {
                ++radius[i];
                --leftEdge;
                ++rightEdge;
            }
            if (i + radius[i] > right) {
                center = i;
                right = i + radius[i];
            }
            if (radius[i] > radius[best]) best = i;
        }
        return s.substr((best - radius[best]) / 2, radius[best]);
    }
};`,
    },
  },
  "palindromic-substrings": {
    name: "Expand around centers",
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
    alternative: {
      name: "Palindrome interval DP",
      time: "O(n²)",
      space: "O(n²)",
      tradeoff: "Expansion skips mismatched regions and needs no table. Interval DP is useful if you also need constant-time palindrome queries.",
      code: `class Solution {
public:
    int countSubstrings(string s) {
        int n = s.size(), total = 0;
        vector<vector<bool>> palindrome(n, vector<bool>(n));
        for (int left = n - 1; left >= 0; --left) {
            for (int right = left; right < n; ++right) {
                if (s[left] != s[right]) continue;
                if (right - left < 2 || palindrome[left + 1][right - 1]) {
                    palindrome[left][right] = true;
                    ++total;
                }
            }
        }
        return total;
    }
};`,
    },
  },
  "decode-ways": {
    name: "Rolling prefix DP",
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
    alternative: {
      name: "Memoized suffix decoding",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Rolling counts avoid recursion. Suffix recursion gives a direct explanation of why a leading zero blocks a branch.",
      code: `class Solution {
public:
    int numDecodings(string s) {
        int n = s.size();
        vector<int> memo(n, -1);
        function<int(int)> decode = [&](int i) {
            if (i == n) return 1;
            if (s[i] == '0') return 0;
            if (memo[i] != -1) return memo[i];
            int ways = decode(i + 1);
            if (i + 1 < n && (s[i] == '1' || (s[i] == '2' && s[i + 1] <= '6')))
                ways += decode(i + 2);
            memo[i] = ways;
            return ways;
        };
        return decode(0);
    }
};`,
    },
  },
  "coin-change": {
    name: "Bottom-up minimum coin DP",
    approach: "Try each of the n denominations as the last coin for every subtotal up to A, the requested amount. A + 1 is larger than any feasible coin count and marks unreachable totals.",
    time: "O(nA + 1)",
    space: "O(A + 1)",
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
    alternative: {
      name: "BFS over subtotals",
      time: "O(nA + 1)",
      space: "O(A + 1)",
      tradeoff: "The DP loop needs no queue. BFS treats each coin as one edge and can stop early when the answer uses few coins.",
      code: `class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> distance(amount + 1, -1);
        queue<int> pending;
        distance[0] = 0;
        pending.push(0);
        while (!pending.empty()) {
            int sum = pending.front();
            pending.pop();
            if (sum == amount) return distance[sum];
            for (int coin : coins) {
                if (coin > amount - sum || distance[sum + coin] != -1) continue;
                distance[sum + coin] = distance[sum] + 1;
                pending.push(sum + coin);
            }
        }
        return -1;
    }
};`,
    },
  },
  "maximum-product-subarray": {
    name: "Rolling min/max DP",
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
    alternative: {
      name: "Prefix and suffix products",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Min/max DP works in one forward pass. Scanning from both ends also works here because nonzero integers have magnitude at least one.",
      code: `class Solution {
public:
    int maxProduct(vector<int>& nums) {
        int n = nums.size();
        long long prefix = 1, suffix = 1, best = nums[0];
        for (int i = 0; i < n; ++i) {
            if (prefix == 0) prefix = 1;
            if (suffix == 0) suffix = 1;
            prefix = max<long long>(INT_MIN, prefix * nums[i]);
            suffix = max<long long>(INT_MIN, suffix * nums[n - 1 - i]);
            best = max({best, prefix, suffix});
        }
        return best;
    }
};`,
    },
  },
  "word-break": {
    name: "Prefix DP with word matching",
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
    alternative: {
      name: "Trie-guided prefix DP",
      time: "O(D + nL)",
      space: "O(D + n)",
      tradeoff: "Direct matching needs no dictionary index. A trie shares common prefixes and checks at most L characters per start, where L is the longest word length.",
      code: `class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        struct Node {
            int next[26] = {};
            bool terminal = false;
        };
        vector<Node> trie(1);
        for (const auto& word : wordDict) {
            int node = 0;
            for (char ch : word) {
                int letter = ch - 'a';
                if (!trie[node].next[letter]) {
                    trie[node].next[letter] = trie.size();
                    trie.emplace_back();
                }
                node = trie[node].next[letter];
            }
            trie[node].terminal = true;
        }

        int n = s.size();
        vector<bool> reachable(n + 1);
        reachable[0] = true;
        for (int i = 0; i < n; ++i) {
            if (!reachable[i]) continue;
            int node = 0;
            for (int j = i; j < n; ++j) {
                node = trie[node].next[s[j] - 'a'];
                if (!node) break;
                if (trie[node].terminal) reachable[j + 1] = true;
            }
        }
        return reachable[n];
    }
};`,
    },
  },
  "longest-increasing-subsequence": {
    name: "Greedy tails with binary search",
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
    alternative: {
      name: "DP by ending index",
      time: "O(n²)",
      space: "O(n)",
      tradeoff: "Binary search scales better for large arrays. Quadratic DP is a useful baseline when you want to explain each possible predecessor explicitly.",
      code: `class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        int n = nums.size(), longest = 0;
        vector<int> length(n, 1);
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < i; ++j) {
                if (nums[j] < nums[i])
                    length[i] = max(length[i], length[j] + 1);
            }
            longest = max(longest, length[i]);
        }
        return longest;
    }
};`,
    },
  },
  "partition-equal-subset-sum": {
    name: "One-row 0/1 knapsack",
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
    alternative: {
      name: "Subset-sum table",
      time: "O(nS)",
      space: "O(nS)",
      tradeoff: "One row saves a factor of n in space. A full table makes the take-or-skip choice explicit and allows backtracking to recover a subset.",
      code: `class Solution {
public:
    bool canPartition(vector<int>& nums) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        if (total % 2) return false;
        int n = nums.size(), target = total / 2;
        vector<vector<bool>> possible(n + 1, vector<bool>(target + 1));
        possible[0][0] = true;
        for (int i = 1; i <= n; ++i) {
            int value = nums[i - 1];
            for (int sum = 0; sum <= target; ++sum) {
                possible[i][sum] = possible[i - 1][sum]
                    || (sum >= value && possible[i - 1][sum - value]);
            }
        }
        return possible[n][target];
    }
};`,
    },
  },
  "unique-paths": {
    name: "Rolling grid DP",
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
    alternative: {
      name: "Binomial coefficient",
      time: "O(min(m, n))",
      space: "O(1)",
      tradeoff: "Grid DP adapts to obstacles or move restrictions. On an open grid, choosing which moves go down gives a faster exact count with 64-bit intermediates under the problem bounds.",
      code: `class Solution {
public:
    int uniquePaths(int m, int n) {
        int moves = m + n - 2;
        int choose = min(m, n) - 1;
        long long ways = 1;
        for (int i = 1; i <= choose; ++i)
            ways = ways * (moves - i + 1) / i;
        return ways;
    }
};`,
    },
  },
  "longest-common-subsequence": {
    name: "Rolling prefix DP",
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
    alternative: {
      name: "Full LCS table",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "One row is enough for the length. Keep the full table when you need to reconstruct an actual common subsequence.",
      code: `class Solution {
public:
    int longestCommonSubsequence(string a, string b) {
        int m = a.size(), n = b.size();
        vector<vector<int>> length(m + 1, vector<int>(n + 1));
        for (int i = 1; i <= m; ++i) {
            for (int j = 1; j <= n; ++j) {
                if (a[i - 1] == b[j - 1])
                    length[i][j] = 1 + length[i - 1][j - 1];
                else
                    length[i][j] = max(length[i - 1][j], length[i][j - 1]);
            }
        }
        return length[m][n];
    }
};`,
    },
  },
  "best-time-to-buy-and-sell-stock-with-cooldown": {
    name: "Three-state rolling DP",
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
    alternative: {
      name: "Backward buy/sell DP",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Three running totals avoid storing future days. Backward DP makes the cooldown explicit by jumping two days after a sale.",
      code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int n = prices.size();
        vector<int> canBuy(n + 2), holding(n + 2);
        for (int i = n - 1; i >= 0; --i) {
            canBuy[i] = max(canBuy[i + 1], holding[i + 1] - prices[i]);
            holding[i] = max(holding[i + 1], canBuy[i + 2] + prices[i]);
        }
        return canBuy[0];
    }
};`,
    },
  },
  "coin-change-ii": {
    name: "One-row unbounded knapsack",
    approach: "Process each of the n denominations once, scanning subtotals upward to A so a coin can be reused without counting permutations. Cap intermediate counts because only the final answer is guaranteed to fit in an int.",
    time: "O(n(A + 1))",
    space: "O(A + 1)",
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
    alternative: {
      name: "Coin-by-amount DP table",
      time: "O(n(A + 1))",
      space: "O(n(A + 1))",
      tradeoff: "One row saves memory. The full table shows why skipping a coin reads the previous row but reusing it reads the current row.",
      code: `class Solution {
public:
    int change(int amount, vector<int>& coins) {
        int n = coins.size();
        vector<vector<long long>> ways(n + 1, vector<long long>(amount + 1));
        ways[0][0] = 1;
        for (int i = 1; i <= n; ++i) {
            int coin = coins[i - 1];
            for (int sum = 0; sum <= amount; ++sum) {
                long long count = ways[i - 1][sum];
                if (sum >= coin) count += ways[i][sum - coin];
                ways[i][sum] = min<long long>(count, INT_MAX);
            }
        }
        return ways[n][amount];
    }
};`,
    },
  },
  "target-sum": {
    name: "Subset-sum reduction",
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
    alternative: {
      name: "Signed-sum DP",
      time: "O(n(S + 1))",
      space: "O(S + 1)",
      tradeoff: "The subset reduction uses a narrower range. Tracking positive and negative totals directly avoids parity checks and mirrors the two choices for each number.",
      code: `class Solution {
public:
    int findTargetSumWays(vector<int>& nums, int target) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        if (abs(target) > total) return 0;
        vector<int> ways(2 * total + 1);
        ways[total] = 1;
        int bound = 0;
        for (int x : nums) {
            vector<int> next(ways.size());
            for (int sum = -bound; sum <= bound; ++sum) {
                next[total + sum + x] += ways[total + sum];
                next[total + sum - x] += ways[total + sum];
            }
            ways.swap(next);
            bound += x;
        }
        return ways[total + target];
    }
};`,
    },
  },
  "interleaving-string": {
    name: "Rolling prefix DP",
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
    alternative: {
      name: "Memoized two-pointer search",
      time: "O((m + 1)(n + 1))",
      space: "O((m + 1)(n + 1))",
      tradeoff: "A rolling row minimizes space. Recursive search can short-circuit after finding one successful path, but needs a cache to avoid repeated branches.",
      code: `class Solution {
public:
    bool isInterleave(string a, string b, string target) {
        int m = a.size(), n = b.size();
        if (m + n != target.size()) return false;
        vector<vector<int>> memo(m + 1, vector<int>(n + 1, -1));
        function<bool(int, int)> match = [&](int i, int j) {
            if (i == m && j == n) return true;
            int& result = memo[i][j];
            if (result != -1) return result == 1;
            char ch = target[i + j];
            result = (i < m && a[i] == ch && match(i + 1, j))
                  || (j < n && b[j] == ch && match(i, j + 1));
            return result == 1;
        };
        return match(0, 0);
    }
};`,
    },
  },
  "longest-increasing-path-in-a-matrix": {
    name: "Layered topological sort",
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
    alternative: {
      name: "Memoized grid DFS",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "Topological layers avoid stack overflow on a winding path. Memoized DFS is shorter when recursion depth is safe.",
      code: `class Solution {
public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {
        int m = matrix.size(), n = matrix[0].size();
        vector<vector<int>> memo(m, vector<int>(n));
        int step[] = {-1, 0, 1, 0, -1};
        function<int(int, int)> longest = [&](int row, int col) {
            int& length = memo[row][col];
            if (length) return length;
            length = 1;
            for (int d = 0; d < 4; ++d) {
                int r = row + step[d], c = col + step[d + 1];
                if (r < 0 || r >= m || c < 0 || c >= n) continue;
                if (matrix[r][c] > matrix[row][col])
                    length = max(length, 1 + longest(r, c));
            }
            return length;
        };
        int best = 0;
        for (int row = 0; row < m; ++row)
            for (int col = 0; col < n; ++col)
                best = max(best, longest(row, col));
        return best;
    }
};`,
    },
  },
  "distinct-subsequences": {
    name: "Reverse-update prefix DP",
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
    alternative: {
      name: "Memoized suffix matching",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "Reverse updates need only one row. Recursion makes skip-or-match choices clear and can prune suffixes too short to complete the target.",
      code: `class Solution {
public:
    int numDistinct(string s, string t) {
        int m = s.size(), n = t.size();
        vector<vector<int>> memo(m, vector<int>(n, -1));
        function<int(int, int)> count = [&](int i, int j) {
            if (j == n) return 1;
            if (m - i < n - j) return 0;
            int& ways = memo[i][j];
            if (ways != -1) return ways;
            ways = count(i + 1, j);
            if (s[i] == t[j]) ways += count(i + 1, j + 1);
            return ways;
        };
        return count(0, 0);
    }
};`,
    },
  },
  "edit-distance": {
    name: "Rolling edit-distance DP",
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
    alternative: {
      name: "Full edit-distance table",
      time: "O((m + 1)(n + 1))",
      space: "O((m + 1)(n + 1))",
      tradeoff: "The rolling row is enough for the minimum cost. Keep every prefix cost if you need to trace an optimal sequence of edits.",
      code: `class Solution {
public:
    int minDistance(string a, string b) {
        int m = a.size(), n = b.size();
        vector<vector<int>> cost(m + 1, vector<int>(n + 1));
        for (int i = 0; i <= m; ++i) cost[i][0] = i;
        for (int j = 0; j <= n; ++j) cost[0][j] = j;
        for (int i = 1; i <= m; ++i) {
            for (int j = 1; j <= n; ++j) {
                int replace = cost[i - 1][j - 1] + (a[i - 1] != b[j - 1]);
                int remove = cost[i - 1][j] + 1;
                int insert = cost[i][j - 1] + 1;
                cost[i][j] = min({replace, remove, insert});
            }
        }
        return cost[m][n];
    }
};`,
    },
  },
  "burst-balloons": {
    name: "Bottom-up interval DP",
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
    alternative: {
      name: "Memoized interval recursion",
      time: "O(n³)",
      space: "O(n²)",
      tradeoff: "Bottom-up iteration avoids recursive calls because every interval is needed. Memoization lets you focus on choosing the last balloon without deriving a fill order.",
      code: `class Solution {
public:
    int maxCoins(vector<int>& nums) {
        int n = nums.size();
        vector<vector<int>> memo(n, vector<int>(n, -1));
        function<int(int, int)> solve = [&](int left, int right) {
            if (left > right) return 0;
            int& best = memo[left][right];
            if (best != -1) return best;
            int before = left == 0 ? 1 : nums[left - 1];
            int after = right == n - 1 ? 1 : nums[right + 1];
            best = 0;
            for (int last = left; last <= right; ++last) {
                int gain = before * nums[last] * after;
                int rest = solve(left, last - 1) + solve(last + 1, right);
                best = max(best, gain + rest);
            }
            return best;
        };
        return solve(0, n - 1);
    }
};`,
    },
  },
  "regular-expression-matching": {
    name: "Bottom-up pattern DP",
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
    alternative: {
      name: "Memoized pattern search",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "The table makes empty-prefix cases visible and avoids recursion. Memoization expresses a star as a choice to skip the pair or consume one more character.",
      code: `class Solution {
public:
    bool isMatch(string s, string p) {
        int m = s.size(), n = p.size();
        vector<vector<int>> memo(m + 1, vector<int>(n + 1, -1));
        function<bool(int, int)> match = [&](int i, int j) {
            if (j == n) return i == m;
            int& answer = memo[i][j];
            if (answer != -1) return answer == 1;
            bool first = i < m && (p[j] == '.' || p[j] == s[i]);
            if (j + 1 < n && p[j + 1] == '*')
                answer = match(i, j + 2) || (first && match(i + 1, j));
            else
                answer = first && match(i + 1, j + 1);
            return answer == 1;
        };
        return match(0, 0);
    }
};`,
    },
  },
};

export default dp;
