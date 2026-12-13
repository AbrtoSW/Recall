const graphs = {
  "kth-largest-element-in-a-stream": {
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
  },
  "last-stone-weight": {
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
  },
  "k-closest-points-to-origin": {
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
  },
  "kth-largest-element-in-an-array": {
    approach: "In ascending order, the kth largest value sits at index n − k. Partition around that index with nth_element instead of fully sorting either side.",
    time: "O(n) average",
    space: "O(1) auxiliary for iterative selection",
    code: `class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        auto target = nums.end() - k;
        nth_element(nums.begin(), target, nums.end());
        return *target;
    }
};`,
  },
  "task-scheduler": {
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
  },
  "design-twitter": {
    approach: "Keep only each user's newest ten posts, since older posts can never make a top-ten feed. Merge the latest posts from the user and their f followees with a max-heap; u counts users and e counts follow links.",
    time: "O(f + 1) per feed, O(1) other operations on average",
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
  },
  "find-median-from-data-stream": {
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
  },
  subsets: {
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
  },
  "combination-sum": {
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
  },
  permutations: {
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
  },
  "subsets-ii": {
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
  },
  "combination-sum-ii": {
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
  },
  "word-search": {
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
  },
  "palindrome-partitioning": {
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
  },
  "letter-combinations-of-a-phone-number": {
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
  },
  "n-queens": {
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
  },
  "number-of-islands": {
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
  },
  "clone-graph": {
    approach: "Map each original node to its unique clone as soon as it is discovered. Traverse the original graph once, wiring every edge to the mapped neighbor so cycles and shared references are preserved.",
    time: "O(V + E)",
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
  },
  "max-area-of-island": {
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
  },
  "pacific-atlantic-water-flow": {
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
  },
  "surrounded-regions": {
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
  },
  "rotting-oranges": {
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
  },
  "walls-and-gates": {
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
  },
  "course-schedule": {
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
  },
  "course-schedule-ii": {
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
  },
  "redundant-connection": {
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
  },
  "number-of-connected-components-in-an-undirected-graph": {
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
  },
  "graph-valid-tree": {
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
  },
  "word-ladder": {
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
  },
};

export default graphs;
