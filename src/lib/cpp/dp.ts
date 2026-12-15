const dp = {
  "reconstruct-itinerary": {
    name: "Iterative Hierholzer traversal",
    pattern: "Graph",
    sources: ["interview-consensus", "neetcode-contrast"],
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
            ranges::sort(destinations, greater<>{});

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
        ranges::reverse(route);
        return route;
    }
};`,
    neetcode: {
      file: "0332-reconstruct-itinerary.cpp",
      name: "Recursive Hierholzer traversal",
      time: "O(E log E) average",
      space: "O(E)",
      comparison: "Both build the route in reverse. NeetCode uses recursion and a multiset per airport; the iterative version sorts once and pops destinations without growing the call stack.",
      code: `class Solution {
public:
    vector<string> findItinerary(vector<vector<string>>& tickets) {
        unordered_map<string, multiset<string>> m;
        for (int i = 0; i < tickets.size(); i++) {
            m[tickets[i][0]].insert(tickets[i][1]);
        }

        vector<string> result;
        dfs(m, "JFK", result);
        reverse(result.begin(), result.end());
        return result;
    }

private:
    void dfs(unordered_map<string, multiset<string>>& m,
        string airport, vector<string>& result) {
        while (!m[airport].empty()) {
            string next = *m[airport].begin();
            m[airport].erase(m[airport].begin());
            dfs(m, next, result);
        }

        result.push_back(airport);
    }
};`,
    },
  },
  "min-cost-to-connect-all-points": {
    name: "Dense Prim’s algorithm",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Grow a minimum spanning tree with Prim’s algorithm. Track the cheapest edge from the tree to each unused point and compute Manhattan distances only when a point joins.",
    time: "O(n²)",
    space: "O(n)",
    code: `class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = ssize(points);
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
    neetcode: {
      file: "1584-min-cost-to-connect-all-points.cpp",
      name: "Dense Prim’s algorithm",
      time: "O(n²)",
      space: "O(n)",
      comparison: "Both run Prim without storing edges. NeetCode tracks the chosen edge cost separately; the primary skips distance calculations for points already in the tree.",
      code: `class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = points.size();
        int edgesUsed = 0;

        vector<bool> inMST(n);
        vector<int> minDist(n, INT_MAX);
        minDist[0] = 0;
        int result = 0;

        while (edgesUsed < n) {
            int currMinEdge = INT_MAX;
            int currNode = -1;

            for (int i = 0; i < n; i++) {
                if (!inMST[i] && currMinEdge > minDist[i]) {
                    currMinEdge = minDist[i];
                    currNode = i;
                }
            }

            result += currMinEdge;
            edgesUsed++;
            inMST[currNode] = true;

            for (int i = 0; i < n; i++) {
                int cost = abs(points[currNode][0] - points[i][0])
                    + abs(points[currNode][1] - points[i][1]);

                if (!inMST[i] && minDist[i] > cost) {
                    minDist[i] = cost;
                }
            }
        }

        return result;
    }
};`,
    },
  },
  "network-delay-time": {
    name: "Dijkstra with a min-heap",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Run Dijkstra’s algorithm from k, skipping stale heap entries. The last arrival determines the delay unless a node is unreachable.",
    time: "O(V + E log V)",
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
    neetcode: {
      file: "0743-network-delay-time.cpp",
      name: "Dijkstra with a min-heap",
      time: "O(V + E log V)",
      space: "O(V + E)",
      comparison: "Both skip stale heap entries in Dijkstra. NeetCode stores each edge as (time, destination), while the primary uses (destination, time) and structured bindings.",
      code: `class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        vector<vector<pair<int, int>>> adj(n + 1);
        for (int i = 0; i < times.size(); i++) {
            int source = times[i][0];
            int dest = times[i][1];
            int time = times[i][2];
            adj[source].push_back({time, dest});
        }

        vector<int> signalReceiveTime(n + 1, INT_MAX);
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
        pq.push({0, k});

        signalReceiveTime[k] = 0;

        while (!pq.empty()) {
            int currNodeTime = pq.top().first;
            int currNode = pq.top().second;
            pq.pop();

            if (currNodeTime > signalReceiveTime[currNode]) {
                continue;
            }

            for (int i = 0; i < adj[currNode].size(); i++) {
                pair<int, int> edge = adj[currNode][i];
                int time = edge.first;
                int neighborNode = edge.second;

                if (signalReceiveTime[neighborNode] > currNodeTime + time) {
                    signalReceiveTime[neighborNode] = currNodeTime + time;
                    pq.push({signalReceiveTime[neighborNode], neighborNode});
                }
            }
        }

        int result = INT_MIN;
        for (int i = 1; i <= n; i++) {
            result = max(result, signalReceiveTime[i]);
        }

        if (result == INT_MAX) {
            return -1;
        }
        return result;
    }
};`,
    },
  },
  "swim-in-rising-water": {
    name: "Min-heap flood fill",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Flood outward from the start, always taking the lowest cell on the frontier. The highest elevation removed so far is the minimum water level needed to reach the flooded region.",
    time: "O(n² log n)",
    space: "O(n²)",
    code: `class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = ssize(grid);
        using Cell = array<int, 3>;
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
    neetcode: {
      file: "0778-swim-in-rising-water.cpp",
      name: "Min-heap flood fill",
      time: "O(n² log n)",
      space: "O(n²)",
      comparison: "Both expand the lowest frontier cell. NeetCode includes the destination height up front and stops when it sees the destination; the primary waits until it pops that cell.",
      code: `class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = grid.size();
        if (n == 1) {
            return 0;
        }

        vector<vector<bool>> visited(n, vector<bool>(n));
        visited[0][0] = true;
        int result = max(grid[0][0], grid[n - 1][n - 1]);

        priority_queue<vector<int>, vector<vector<int>>, greater<vector<int>>> pq;
        pq.push({result, 0, 0});

        while (!pq.empty()) {
            vector<int> curr = pq.top();
            pq.pop();

            result = max(result, curr[0]);

            for (int i = 0; i < 4; i++) {
                int x = curr[1] + dirs[i][0];
                int y = curr[2] + dirs[i][1];

                if (x < 0 || x >= n || y < 0 || y >= n || visited[x][y]) {
                    continue;
                }

                if (x == n - 1 && y == n - 1) {
                    return result;
                }

                pq.push({grid[x][y], x, y});
                visited[x][y] = true;
            }
        }

        return -1;
    }

private:
    vector<vector<int>> dirs = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
};`,
    },
  },
  "alien-dictionary": {
    name: "Kahn’s topological sort",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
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

        for (int i = 1; i < ssize(words); ++i) {
            const auto& a = words[i - 1];
            const auto& b = words[i];
            int j = 0;
            while (j < ssize(a) && j < ssize(b) && a[j] == b[j]) ++j;
            if (j == ssize(b) && a.size() > b.size()) return "";
            if (j == ssize(a) || j == ssize(b)) continue;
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
        return ssize(order) == letters ? order : "";
    }
};`,
    neetcode: {
      file: "0269-alien-dictionary.cpp",
      name: "Map-based Kahn’s algorithm",
      time: "O(N log(A + 1))",
      space: "O(A + E)",
      comparison: "Both topologically sort letters. NeetCode stores E mismatch edges including repeats in adjacency lists; the primary deduplicates edges in a fixed alphabet matrix.",
      code: `class Solution {
public:
    string alienOrder(vector<string>& words) {
        map<char, int> degree;
        map<char, vector<char>> graph;
        int n = words.size();
        for (const auto& word : words) {
            for (char ch : word) degree[ch] = 0;
        }

        for (int i = 0; i < n - 1; ++i) {
            const auto& first = words[i];
            const auto& second = words[i + 1];
            int length = min(first.size(), second.size());
            int j = 0;
            for (; j < length; ++j) {
                char x = first[j], y = second[j];
                if (x != y) {
                    graph[x].push_back(y);
                    ++degree[y];
                    break;
                }
            }
            if (j == length && first.size() > second.size()) return "";
        }

        string result;
        queue<char> q;
        for (auto [ch, count] : degree) {
            if (count == 0) q.push(ch);
        }
        while (!q.empty()) {
            char x = q.front();
            q.pop();
            result += x;
            for (char y : graph[x]) {
                if (--degree[y] == 0) q.push(y);
            }
        }
        return result.size() == degree.size() ? result : "";
    }
};`,
    },
  },
  "cheapest-flights-within-k-stops": {
    name: "Bounded Bellman–Ford",
    pattern: "Graph",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0787-cheapest-flights-within-k-stops.cpp",
      name: "Bounded Bellman–Ford",
      time: "O((k + 1)(V + E))",
      space: "O(V)",
      comparison: "Both freeze the previous round’s prices so each pass adds at most one flight. NeetCode copies the updated prices back; the primary swaps the vectors.",
      code: `class Solution {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
        vector<int> prices(n, INT_MAX);
        prices[src] = 0;

        for (int i = 0; i < k + 1; i++) {
            vector<int> tmpPrices(begin(prices), end(prices));

            for (auto it : flights) {
                int s = it[0];
                int d = it[1];
                int p = it[2];

                if (prices[s] == INT_MAX) continue;

                if (prices[s] + p < tmpPrices[d]) {
                    tmpPrices[d] = prices[s] + p;
                }
            }
            prices = tmpPrices;
        }
        return prices[dst] == INT_MAX ? -1 : prices[dst];
    }
};`,
    },
  },
  "climbing-stairs": {
    name: "Rolling Fibonacci DP",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0070-climbing-stairs.cpp",
      name: "Rolling Fibonacci DP",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both keep two counts. NeetCode starts at steps one and two, while counting the empty climb lets the primary skip separate base-case returns.",
      code: `class Solution {
public:
    int climbStairs(int n) {
        if (n == 1) {
            return 1;
        }
        if (n == 2) {
            return 2;
        }

        int first = 1;
        int second = 2;
        int result = 0;

        for (int i = 2; i < n; i++) {
            result = first + second;
            first = second;
            second = result;
        }

        return result;
    }
};`,
    },
  },
  "min-cost-climbing-stairs": {
    name: "Rolling cost DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Reaching either starting step is free. For each later step, choose the cheaper of reaching and paying for one of the two steps below it.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        int twoBack = 0, oneBack = 0;
        for (int step = 2; step <= ssize(cost); ++step) {
            int best = min(oneBack + cost[step - 1], twoBack + cost[step - 2]);
            twoBack = oneBack;
            oneBack = best;
        }
        return oneBack;
    }
};`,
    neetcode: {
      file: "0746-min-cost-climbing-stairs.cpp",
      name: "Rolling cost DP",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both compute the same minimum from two previous costs. NeetCode saves the old one-step cost before overwriting it; the primary computes the new cost first.",
      code: `class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        int downOne = 0;
        int downTwo = 0;

        for (int i = 2; i <= cost.size(); i++) {
            int temp = downOne;
            downOne = min(downOne + cost[i - 1], downTwo + cost[i - 2]);
            downTwo = temp;
        }

        return downOne;
    }
};`,
    },
  },
  "house-robber": {
    name: "Rolling take-or-skip DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0198-house-robber.cpp",
      name: "Rolling take-or-skip DP",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both choose between skipping the house and taking its cash plus the two-back total. NeetCode indexes the array; the primary iterates over cash values directly.",
      code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int prev = 0;
        int curr = 0;
        int next = 0;

        for (int i = 0; i < nums.size(); i++) {
            next = max(prev + nums[i], curr);
            prev = curr;
            curr = next;
        }

        return curr;
    }
};`,
    },
  },
  "house-robber-ii": {
    name: "Two linear DP passes",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "The first and last houses are neighbors, so every valid plan skips at least one of them. Solve the two resulting linear ranges and take the better total.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int n = ssize(nums);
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
    neetcode: {
      file: "0213-house-robber-ii.cpp",
      name: "Two linear DP passes",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both exclude one endpoint per pass. NeetCode’s helper uses inclusive bounds, while the primary lambda uses half-open ranges like standard C++ algorithms.",
      code: `class Solution {
public:
    int rob(vector<int>& nums) {
        int n = nums.size();

        if (n == 1) {
            return nums[0];
        }

        int range1 = robber(nums, 0, n - 2);
        int range2 = robber(nums, 1, n - 1);

        return max(range1, range2);
    }

private:
    int robber(vector<int>& nums, int start, int end) {
        int prev = 0;
        int curr = 0;
        int next = 0;

        for (int i = start; i <= end; i++) {
            next = max(prev + nums[i], curr);
            prev = curr;
            curr = next;
        }

        return curr;
    }
};`,
    },
  },
  "longest-palindromic-substring": {
    name: "Expand around centers",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Expand around each character and each gap to cover odd and even palindromes. Save the best boundaries and copy the substring only once.",
    time: "O(n²)",
    space: "O(1)",
    code: `class Solution {
public:
    string longestPalindrome(string s) {
        int n = ssize(s), start = 0, longest = 0;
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
    neetcode: {
      file: "0005-longest-palindromic-substring.cpp",
      name: "Expand around centers",
      time: "O(n²)",
      space: "O(1)",
      comparison: "Both expand odd and even centers. NeetCode updates the best bounds through reference parameters; the primary captures those bounds in a local lambda.",
      code: `class Solution {
public:
    string longestPalindrome(string s) {
        int maxStart = 0;
        int maxLength = 1;

        for (int i = 0; i + 1 < s.size(); i++) {
            middleOut(s, i, i, maxStart, maxLength);
            middleOut(s, i, i + 1, maxStart, maxLength);
        }

        return s.substr(maxStart, maxLength);
    }

private:
    void middleOut(const string& s, int i, int j, int& maxStart, int& maxLength) {
        while (i >= 0 && j < s.size() && s[i] == s[j]) {
            i--;
            j++;
        }
        if (j - i - 1 > maxLength) {
            maxStart = i + 1;
            maxLength = j - i - 1;
        }
    }
};`,
    },
  },
  "palindromic-substrings": {
    name: "Expand around centers",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Each palindromic occurrence has a unique center and radius. Count every successful expansion from both character centers and gaps.",
    time: "O(n²)",
    space: "O(1)",
    code: `class Solution {
public:
    int countSubstrings(string s) {
        int n = ssize(s), total = 0;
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
    neetcode: {
      file: "0647-palindromic-substrings.cpp",
      name: "Expand around centers",
      time: "O(n²)",
      space: "O(1)",
      comparison: "Both count each successful expansion. NeetCode calls a helper twice per index; the primary loops over the two center offsets inline.",
      code: `class Solution {
public:
    int countSubstrings(string s) {
        int result = 0;

        for (int i = 0; i < s.size(); i++) {
            middleOut(s, i, i, result);
            middleOut(s, i, i + 1, result);
        }

        return result;
    }

private:
    void middleOut(const string& s, int i, int j, int& result) {
        while (i >= 0 && j < s.size() && s[i] == s[j]) {
            result++;
            i--;
            j++;
        }
    }
};`,
    },
  },
  "decode-ways": {
    name: "Rolling prefix DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Extend a decoded prefix with a nonzero digit or a pair from 10 through 26. A zero cannot stand alone, so only a valid pair can rescue it.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int numDecodings(string s) {
        int twoBack = 0, oneBack = 1;
        for (int i = 0; i < ssize(s); ++i) {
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
    neetcode: {
      file: "0091-decode-ways.cpp",
      name: "Prefix DP table",
      time: "O(n)",
      space: "O(n)",
      comparison: "NeetCode parses one- and two-digit substrings and stores every prefix count. The primary checks digits directly and needs only the last two counts.",
      code: `class Solution {
public:
    int numDecodings(string s) {
        if (s[0] == '0') {
            return 0;
        }
        int n = s.size();

        vector<long long> dp(n + 1);
        dp[0] = 1;
        dp[1] = 1;

        for (int i = 2; i <= n; i++) {
            int ones = stoi(s.substr(i - 1, 1));
            if (ones >= 1 && ones <= 9) {
                dp[i] += dp[i - 1];
            }
            int tens = stoi(s.substr(i - 2, 2));
            if (tens >= 10 && tens <= 26) {
                dp[i] += dp[i - 2];
            }
            dp[i] = min<long long>(dp[i], INT_MAX);
        }

        return dp[n];
    }
};`,
    },
  },
  "coin-change": {
    name: "Bottom-up minimum coin DP",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0322-coin-change.cpp",
      name: "Bottom-up minimum coin DP",
      time: "O(nA + 1)",
      space: "O(A + 1)",
      comparison: "Both try each coin for every amount and use A + 1 for unreachable totals. NeetCode indexes coins, while the primary compares each coin value directly with the subtotal.",
      code: `class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> dp(amount + 1, amount + 1);
        dp[0] = 0;

        for (int i = 1; i < amount + 1; i++) {
            for (int j = 0; j < coins.size(); j++) {
                if (i - coins[j] >= 0) {
                    dp[i] = min(dp[i], 1 + dp[i - coins[j]]);
                }
            }
        }

        if (dp[amount] == amount + 1) {
            return -1;
        }
        return dp[amount];
    }
};`,
    },
  },
  "maximum-product-subarray": {
    name: "Rolling min/max DP",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0152-maximum-product-subarray.cpp",
      name: "Rolling min/max DP",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both track the largest and smallest products. NeetCode compares all three candidates explicitly; the primary swaps extremes on a negative factor before updating them.",
      code: `class Solution {
public:
    int maxProduct(vector<int>& nums) {
        long long res = nums[0];
        long long curMin = 1, curMax = 1;

        for (int i = 0; i < nums.size(); i++) {
            long long n = nums[i];

            long long tmp = curMax * n;
            curMax = max(max(n * curMax, n * curMin), n);
            curMin = min(min(tmp, n * curMin), n);
            curMin = max<long long>(curMin, INT_MIN);
            res = max(res, curMax);
        }

        return res;
    }
};`,
    },
  },
  "word-break": {
    name: "Prefix DP with word matching",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "From each reachable prefix, test which dictionary words can extend it without allocating substrings. With D total dictionary characters, each starting position costs at most O(D).",
    time: "O(nD)",
    space: "O(n)",
    code: `class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        int n = ssize(s);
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
    neetcode: {
      file: "0139-word-break.cpp",
      name: "Prefix DP with a hash set",
      time: "O(D + n³) average",
      space: "O(D + n)",
      comparison: "NeetCode tries split points and hashes copied substrings, which can take cubic time. The primary compares dictionary words in place from reachable positions, a good fit for a small dictionary.",
      code: `class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        unordered_set<string> words;
        for (int i = 0; i < wordDict.size(); i++) {
            words.insert(wordDict[i]);
        }

        int n = s.size();
        vector<bool> dp(n + 1);
        dp[0] = true;

        for (int i = 1; i <= n; i++) {
            for (int j = i - 1; j >= 0; j--) {
                if (dp[j]) {
                    string word = s.substr(j, i - j);
                    if (words.find(word) != words.end()) {
                        dp[i] = true;
                        break;
                    }
                }
            }
        }

        return dp[n];
    }
};`,
    },
  },
  "longest-increasing-subsequence": {
    name: "Greedy tails with binary search",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Keep the smallest possible tail for every subsequence length. Replace the first tail at least as large as the new value, so equal values never extend a strictly increasing sequence.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        vector<int> tails;
        for (int x : nums) {
            auto pos = ranges::lower_bound(tails, x);
            if (pos == tails.end())
                tails.push_back(x);
            else
                *pos = x;
        }
        return tails.size();
    }
};`,
    neetcode: {
      file: "0300-longest-increasing-subsequence.cpp",
      name: "DP by ending index",
      time: "O(n²)",
      space: "O(n)",
      comparison: "NeetCode checks every earlier index, making the recurrence easy to derive. The primary uses binary search on minimum tails for better scaling.",
      code: `class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        int n = nums.size();
        vector<int> dp(n, 1);
        int result = 1;

        for (int i = 1; i < n; i++) {
            for (int j = 0; j < i; j++) {
                if (nums[j] < nums[i]) {
                    dp[i] = max(dp[i], dp[j] + 1);
                }
            }
            result = max(result, dp[i]);
        }

        return result;
    }
};`,
    },
  },
  "partition-equal-subset-sum": {
    name: "One-row 0/1 knapsack",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0416-partition-equal-subset-sum.cpp",
      name: "Hash-set subset sums",
      time: "O(nS) average",
      space: "O(S)",
      comparison: "NeetCode builds a set of reachable sums per number, useful when few sums occur. The primary avoids hashing and reuses one compact row by scanning backward.",
      code: `class Solution {
public:
    bool canPartition(vector<int>& nums) {
        int target = 0;
        for (int i = 0; i < nums.size(); i++) {
            target += nums[i];
        }
        if (target % 2 != 0) {
            return false;
        }
        target /= 2;

        unordered_set<int> dp;
        dp.insert(0);

        for (int i = 0; i < nums.size(); i++) {
            unordered_set<int> dpNext;
            for (auto it = dp.begin(); it != dp.end(); it++) {
                if (*it + nums[i] == target) {
                    return true;
                }
                dpNext.insert(*it + nums[i]);
                dpNext.insert(*it);
            }
            dp = dpNext;
        }

        return false;
    }
};`,
    },
  },
  "unique-paths": {
    name: "Rolling grid DP",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0062-unique-paths.cpp",
      name: "Full grid DP",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "NeetCode stores the entire grid, making the top and left dependencies explicit. The primary keeps just the shorter dimension because earlier rows are no longer needed.",
      code: `class Solution {
public:
    int uniquePaths(int m, int n) {
        vector<vector<int>> grid(m, vector<int>(n, 0));

        for (int i = 0; i < m; i++) {
            grid[i][0] = 1;
        }
        for (int j = 0; j < n; j++) {
            grid[0][j] = 1;
        }
        for (int i = 1; i < m; i++) {
            for (int j = 1; j < n; j++) {
                grid[i][j] = grid[i - 1][j] + grid[i][j - 1];
            }
        }

        return grid[m - 1][n - 1];
    }
};`,
    },
  },
  "longest-common-subsequence": {
    name: "Rolling prefix DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
            for (int j = 1; j <= ssize(b); ++j) {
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
    neetcode: {
      file: "1143-longest-common-subsequence.cpp",
      name: "Suffix DP table",
      time: "O(mn)",
      space: "O(mn)",
      comparison: "NeetCode fills a suffix table backward, which supports tracing a subsequence. The primary scans prefixes forward and keeps just one row for the length.",
      code: `class Solution {
public:
    int longestCommonSubsequence(string text1, string text2) {
        int m = text1.size();
        int n = text2.size();
        vector<vector<int>> dp(m + 1, vector<int>(n + 1));

        for (int i = m - 1; i >= 0; i--) {
            for (int j = n - 1; j >= 0; j--) {
                if (text1[i] == text2[j]) {
                    dp[i][j] = 1 + dp[i + 1][j + 1];
                } else {
                    dp[i][j] = max(dp[i + 1][j], dp[i][j + 1]);
                }
            }
        }

        return dp[0][0];
    }
};`,
    },
  },
  "best-time-to-buy-and-sell-stock-with-cooldown": {
    name: "Three-state rolling DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Track profits for holding a share, selling today, or resting without a share. Buy only from yesterday’s resting state to enforce the cooldown.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = -prices[0], sold = 0, rest = 0;
        for (int i = 1; i < ssize(prices); ++i) {
            int sellToday = hold + prices[i];
            hold = max(hold, rest - prices[i]);
            rest = max(rest, sold);
            sold = sellToday;
        }
        return max(rest, sold);
    }
};`,
    neetcode: {
      file: "0309-best-time-to-buy-and-sell-stock-with-cooldown.cpp",
      name: "Three-state rolling DP",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both use hold, sold and rest states. NeetCode starts before day one with an impossible holding profit; the primary initializes holding from the first price.",
      code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int sold = 0;
        int hold = INT_MIN;
        int rest = 0;

        for (int i = 0; i < prices.size(); i++) {
            int prevSold = sold;
            sold = hold + prices[i];
            hold = max(hold, rest - prices[i]);
            rest = max(rest, prevSold);
        }

        return max(sold, rest);
    }
};`,
    },
  },
  "coin-change-ii": {
    name: "One-row unbounded knapsack",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0518-coin-change-ii.cpp",
      name: "Memoized take-or-skip DFS",
      time: "O(K log(K + 1))",
      space: "O(K)",
      comparison: "NeetCode caches up to K = n(A + 1) coin-and-sum states in an ordered map. The primary removes map lookups and recursion by updating one row in coin order.",
      code: `class Solution {
public:
    int change(int amount, vector<int>& coins) {
        dp.clear();
        return dfs(amount, coins, 0, 0);
    }

private:
    map<pair<int, int>, int> dp;

    int dfs(int amount, vector<int>& coins, int i, int sum) {
        if (sum == amount) {
            return 1;
        }
        if (sum > amount) {
            return 0;
        }
        if (i == coins.size()) {
            return 0;
        }
        if (dp.contains({i, sum})) {
            return dp[{i, sum}];
        }

        dp[{i, sum}] = dfs(amount, coins, i, sum + coins[i])
                     + dfs(amount, coins, i + 1, sum);

        return dp[{i, sum}];
    }
};`,
    },
  },
  "target-sum": {
    name: "Subset-sum reduction",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0494-target-sum.cpp",
      name: "Memoized sign choices",
      time: "O(K log(K + 1))",
      space: "O(K)",
      comparison: "NeetCode directly explores both signs and caches up to K = n(2S + 1) states in an ordered map. The primary uses the subset-sum identity to work in a smaller array.",
      code: `class Solution {
public:
    int findTargetSumWays(vector<int>& nums, int target) {
        dp.clear();
        return backtrack(nums, target, 0, 0);
    }

private:
    map<pair<int, int>, int> dp;

    int backtrack(vector<int>& nums, int target, int i, int total) {
        if (i == nums.size()) {
            return total == target ? 1 : 0;
        }
        if (dp.contains({i, total})) {
            return dp[{i, total}];
        }

        dp[{i, total}] = backtrack(nums, target, i + 1, total + nums[i])
                       + backtrack(nums, target, i + 1, total - nums[i]);

        return dp[{i, total}];
    }
};`,
    },
  },
  "interleaving-string": {
    name: "Rolling prefix DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
        for (int i = 0; i <= ssize(a); ++i) {
            for (int j = 0; j <= ssize(b); ++j) {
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
    neetcode: {
      file: "0097-interleaving-string.cpp",
      name: "Memoized two-index DFS",
      time: "O(K log(K + 1))",
      space: "O(K)",
      comparison: "NeetCode stops at the first valid path and caches failed index pairs in an ordered map, with K = (m + 1)(n + 1) possible pairs. The primary avoids tree lookups and keeps one row.",
      code: `class Solution {
public:
    bool isInterleave(string s1, string s2, string s3) {
        dp.clear();
        if (s3.size() != s1.size() + s2.size()) {
            return false;
        }
        return dfs(s1, s2, s3, 0, 0);
    }

private:
    map<pair<int, int>, bool> dp;

    bool dfs(const string& s1, const string& s2, const string& s3, int i, int j) {
        if (i == s1.size() && j == s2.size()) {
            return true;
        }
        if (dp.contains({i, j})) {
            return dp[{i, j}];
        }

        if (i < s1.size() && s1[i] == s3[i + j] && dfs(s1, s2, s3, i + 1, j)) {
            return true;
        }
        if (j < s2.size() && s2[j] == s3[i + j] && dfs(s1, s2, s3, i, j + 1)) {
            return true;
        }

        dp[{i, j}] = false;
        return dp[{i, j}];
    }
};`,
    },
  },
  "longest-increasing-path-in-a-matrix": {
    name: "Layered topological sort",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Direct edges from smaller cells to larger neighbors, forming an acyclic graph. Remove cells with no smaller predecessors in layers; the last layer number is the longest path length.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {
        int m = ssize(matrix), n = ssize(matrix[0]);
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
    neetcode: {
      file: "0329-longest-increasing-path-in-a-matrix.cpp",
      name: "Memoized grid DFS",
      time: "O(mn log(mn + 1))",
      space: "O(mn)",
      comparison: "NeetCode caches each cell’s longest path in an ordered map. The primary counts topological layers with arrays, avoiding logarithmic lookups and deep recursion.",
      code: `class Solution {
public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {
        dp.clear();
        int m = matrix.size();
        int n = matrix[0].size();
        int result = 0;

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                result = max(result, dfs(matrix, -1, i, j, m, n));
            }
        }

        return result;
    }

private:
    map<pair<int, int>, int> dp;

    int dfs(vector<vector<int>>& matrix, int prev, int i, int j, int m, int n) {
        if (i < 0 || i >= m || j < 0 || j >= n || matrix[i][j] <= prev) {
            return 0;
        }
        if (dp.contains({i, j})) {
            return dp[{i, j}];
        }

        int result = 1;
        result = max(result, 1 + dfs(matrix, matrix[i][j], i - 1, j, m, n));
        result = max(result, 1 + dfs(matrix, matrix[i][j], i + 1, j, m, n));
        result = max(result, 1 + dfs(matrix, matrix[i][j], i, j - 1, m, n));
        result = max(result, 1 + dfs(matrix, matrix[i][j], i, j + 1, m, n));
        dp[{i, j}] = result;

        return dp[{i, j}];
    }
};`,
    },
  },
  "distinct-subsequences": {
    name: "Reverse-update prefix DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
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
            for (int j = ssize(t); j > 0; --j) {
                if (ch == t[j - 1])
                    ways[j] = min<long long>(INT_MAX, ways[j] + ways[j - 1]);
            }
        }
        return ways.back();
    }
};`,
    neetcode: {
      file: "0115-distinct-subsequences.cpp",
      name: "Memoized suffix counting",
      time: "O(mn log(mn + 1))",
      space: "O(mn)",
      comparison: "NeetCode branches on using or skipping a match and caches suffix counts in an ordered map. The primary scans one row backward to avoid recursion and tree lookups.",
      code: `class Solution {
public:
    int numDistinct(string s, string t) {
        dp.clear();
        return dfs(s, t, 0, 0);
    }

private:
    map<pair<int, int>, int> dp;

    int dfs(string& s, string& t, int i, int j) {
        if (j == t.size()) {
            return 1;
        }
        if (i == s.size()) {
            return 0;
        }
        if (dp.contains({i, j})) {
            return dp[{i, j}];
        }

        if (s[i] == t[j]) {
            dp[{i, j}] = dfs(s, t, i + 1, j + 1) + dfs(s, t, i + 1, j);
        } else {
            dp[{i, j}] = dfs(s, t, i + 1, j);
        }
        return dp[{i, j}];
    }
};`,
    },
  },
  "edit-distance": {
    name: "Rolling edit-distance DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Matching characters cost nothing beyond the diagonal prefix. Otherwise add one to the cheapest deletion, insertion, or replacement, keeping only one row and the previous diagonal.",
    time: "O((m + 1)(n + 1))",
    space: "O(min(m, n) + 1)",
    code: `class Solution {
public:
    int minDistance(string a, string b) {
        if (a.size() < b.size()) a.swap(b);
        vector<int> cost(b.size() + 1);
        iota(cost.begin(), cost.end(), 0);
        for (int i = 1; i <= ssize(a); ++i) {
            int diagonal = cost[0];
            cost[0] = i;
            for (int j = 1; j <= ssize(b); ++j) {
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
    neetcode: {
      file: "0072-edit-distance.cpp",
      name: "Full edit-distance table",
      time: "O((m + 1)(n + 1))",
      space: "O((m + 1)(n + 1))",
      comparison: "NeetCode’s full prefix table lets you trace the edits. The primary saves space by retaining just the shorter row and the previous diagonal.",
      code: `class Solution {
public:
    int minDistance(string word1, string word2) {
        int m = word1.size();
        int n = word2.size();
        vector<vector<int>> dp(m + 1, vector<int>(n + 1));

        for (int i = 1; i <= m; i++) {
            dp[i][0] = i;
        }
        for (int j = 1; j <= n; j++) {
            dp[0][j] = j;
        }

        for (int i = 1; i <= m; i++) {
            for (int j = 1; j <= n; j++) {
                if (word1[i - 1] == word2[j - 1]) {
                    dp[i][j] = dp[i - 1][j - 1];
                } else {
                    dp[i][j] = min(dp[i - 1][j - 1], min(dp[i - 1][j], dp[i][j - 1])) + 1;
                }
            }
        }

        return dp[m][n];
    }
};`,
    },
  },
  "burst-balloons": {
    name: "Bottom-up interval DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Choose the last balloon to burst inside each open interval, so its two surviving neighbors are known. The intervals on either side are independent and can be solved from shortest to longest.",
    time: "O(n³)",
    space: "O(n²)",
    code: `class Solution {
public:
    int maxCoins(vector<int>& nums) {
        int n = ssize(nums);
        vector<int> value(n + 2, 1);
        ranges::copy(nums, value.begin() + 1);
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
    neetcode: {
      file: "0312-burst-balloons.cpp",
      name: "Memoized interval DP",
      time: "O(n³)",
      space: "O(n²)",
      comparison: "Both choose the last balloon to burst. NeetCode recursively solves inclusive intervals; the primary fills open intervals by width without a call stack.",
      code: `class Solution {
public:
    int maxCoins(vector<int>& input) {
        auto nums = input;
        nums.insert(nums.begin(), 1);
        nums.insert(nums.end(), 1);
        int n = nums.size();
        vector<vector<int>> memo(n, vector<int>(n, -1));

        return dp(nums, memo, 1, n - 2);
    }

private:
    int dp(vector<int>& nums, vector<vector<int>>& memo, int left, int right) {
        if (right - left < 0) {
            return 0;
        }

        if (memo[left][right] != -1) {
            return memo[left][right];
        }

        int result = 0;
        for (int i = left; i <= right; i++) {
            int curr = nums[left - 1] * nums[i] * nums[right + 1];

            int remaining = dp(nums, memo, left, i - 1) + dp(nums, memo, i + 1, right);
            result = max(result, curr + remaining);
        }

        memo[left][right] = result;
        return result;
    }
};`,
    },
  },
  "regular-expression-matching": {
    name: "Bottom-up pattern DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Match text and pattern prefixes, using the diagonal for a literal or dot. For a star, either skip its entire pair or consume one matching character while keeping the pair available.",
    time: "O(mn)",
    space: "O(mn)",
    code: `class Solution {
public:
    bool isMatch(string s, string p) {
        int m = ssize(s), n = ssize(p);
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
    neetcode: {
      file: "0010-regular-expression-matching.cpp",
      name: "Memoized pattern DFS",
      time: "O(mn log(mn + 1))",
      space: "O(mn)",
      comparison: "NeetCode can stop after one successful branch but uses an ordered map for suffix states. The primary fills a prefix table with constant-time lookups.",
      code: `class Solution {
public:
    bool isMatch(string s, string p) {
        dp.clear();
        return dfs(s, p, 0, 0);
    }

private:
    map<pair<int, int>, bool> dp;

    bool dfs(string& s, string& p, int i, int j) {
        if (dp.contains({i, j})) {
            return dp[{i, j}];
        }

        if (i >= s.size() && j >= p.size()) {
            return true;
        }
        if (j >= p.size()) {
            return false;
        }

        bool match = i < s.size() && (s[i] == p[j] || p[j] == '.');
        if (j + 1 < p.size() && p[j + 1] == '*') {
            dp[{i, j}] = dfs(s, p, i, j + 2) || (match && dfs(s, p, i + 1, j));
            return dp[{i, j}];
        }

        if (match) {
            dp[{i, j}] = dfs(s, p, i + 1, j + 1);
            return dp[{i, j}];
        }

        dp[{i, j}] = false;
        return dp[{i, j}];
    }
};`,
    },
  },
};

export default dp;
