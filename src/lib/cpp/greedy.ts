const greedy = {
  "maximum-subarray": {
    name: "Kadane’s algorithm",
    approach: "At each number, either extend the best subarray ending just before it or start fresh. Track the largest ending sum seen, starting with the first number so all-negative inputs work.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int endingHere = nums[0];
        int best = endingHere;
        for (int i = 1; i < nums.size(); ++i) {
            endingHere = max(nums[i], endingHere + nums[i]);
            best = max(best, endingHere);
        }
        return best;
    }
};`,
    alternative: {
      name: "Minimum prefix sum",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Kadane’s recurrence needs only the previous ending sum. Use prefix sums when explaining the answer as a difference between two boundaries.",
      code: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int prefix = 0, smallest = 0, best = INT_MIN;
        for (int num : nums) {
            prefix += num;
            best = max(best, prefix - smallest);
            smallest = min(smallest, prefix);
        }
        return best;
    }
};`,
    },
  },
  "jump-game": {
    name: "Greedy forward reach",
    approach: "Keep the farthest index reachable from the prefix scanned so far. If the next index lies beyond that boundary, no earlier jump can cross the gap.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool canJump(vector<int>& nums) {
        int farthest = 0;
        for (int i = 0; i < nums.size(); ++i) {
            if (i > farthest) return false;
            farthest = max(farthest, i + nums[i]);
            if (farthest >= nums.size() - 1) return true;
        }
        return true;
    }
};`,
    alternative: {
      name: "Backward goal scan",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "The forward scan can stop at the first gap. Scanning backward is just as efficient if you prefer proving which positions can reach the goal.",
      code: `class Solution {
public:
    bool canJump(vector<int>& nums) {
        int goal = nums.size() - 1;
        for (int i = goal - 1; i >= 0; --i) {
            if (i + nums[i] >= goal) goal = i;
        }
        return goal == 0;
    }
};`,
    },
  },
  "jump-game-ii": {
    name: "Greedy range expansion",
    approach: "Scan all positions reachable with the current jump count to find the farthest next landing. Only count another jump when the current range ends, stopping before the last index.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int jump(vector<int>& nums) {
        int last = static_cast<int>(nums.size()) - 1;
        int jumps = 0, rangeEnd = 0, farthest = 0;
        for (int i = 0; i < last; ++i) {
            farthest = max(farthest, i + nums[i]);
            if (i == rangeEnd) {
                if (farthest == rangeEnd) return -1;
                ++jumps;
                rangeEnd = farthest;
            }
        }
        return jumps;
    }
};`,
    alternative: {
      name: "Minimum jumps DP",
      time: "O(n²)",
      space: "O(n)",
      tradeoff: "This slower baseline checks every reachable landing. Greedy compresses all positions at the same jump count into one range.",
      code: `class Solution {
public:
    int jump(vector<int>& nums) {
        int n = nums.size();
        vector<int> jumps(n, n);
        jumps[0] = 0;
        for (int i = 0; i < n; ++i) {
            if (jumps[i] == n) break;
            int end = min(n - 1, i + nums[i]);
            for (int j = i + 1; j <= end; ++j) {
                jumps[j] = min(jumps[j], jumps[i] + 1);
            }
        }
        return jumps.back() == n ? -1 : jumps.back();
    }
};`,
    },
  },
  "gas-station": {
    name: "Greedy start elimination",
    approach: "When the tank goes negative, every start since the last reset also fails because it skips a nonnegative prefix. The remaining candidate works exactly when total gas covers total cost.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
        int start = 0, tank = 0, total = 0;
        for (int i = 0; i < gas.size(); ++i) {
            int net = gas[i] - cost[i];
            total += net;
            tank += net;
            if (tank < 0) {
                start = i + 1;
                tank = 0;
            }
        }
        return total >= 0 ? start : -1;
    }
};`,
    alternative: {
      name: "Lowest prefix balance",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Resetting on a deficit explains why starts fail. Starting after the lowest prefix shows directly why the remaining route stays nonnegative.",
      code: `class Solution {
public:
    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
        int balance = 0, lowest = 0, start = 0;
        for (int i = 0; i < gas.size(); ++i) {
            balance += gas[i] - cost[i];
            if (balance < lowest) {
                lowest = balance;
                start = i + 1;
            }
        }
        return balance < 0 ? -1 : start;
    }
};`,
    },
  },
  "hand-of-straights": {
    name: "Ordered frequency map",
    approach: "The smallest remaining card must start a group, since nothing smaller can precede it. Use an ordered frequency map to consume one copy of each consecutive value and remove exhausted keys.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        if (hand.size() % groupSize != 0) return false;
        map<int, int> counts;
        for (int card : hand) ++counts[card];

        while (!counts.empty()) {
            int start = counts.begin()->first;
            for (int offset = 0; offset < groupSize; ++offset) {
                auto it = counts.find(start + offset);
                if (it == counts.end()) return false;
                if (--it->second == 0) counts.erase(it);
            }
        }
        return true;
    }
};`,
    alternative: {
      name: "Sorted hand and hash counts",
      time: "O(n log n) average",
      space: "O(n)",
      tradeoff: "The ordered map preserves the hand and guarantees logarithmic lookups. Sorting in place lets you consume all groups with the same start in one batch.",
      code: `class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        if (hand.size() % groupSize != 0) return false;
        sort(hand.begin(), hand.end());
        unordered_map<int, int> remaining;
        for (int card : hand) ++remaining[card];

        for (int start : hand) {
            int groups = remaining[start];
            if (groups == 0) continue;
            for (int offset = 0; offset < groupSize; ++offset) {
                int& copies = remaining[start + offset];
                if (copies < groups) return false;
                copies -= groups;
            }
        }
        return true;
    }
};`,
    },
  },
  "merge-triplets-to-form-target-triplet": {
    name: "Greedy coordinate coverage",
    approach: "Discard triplets that exceed the target anywhere, since a maximum can never undo an overshoot. Among the rest, each target coordinate must be matched at least once.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool mergeTriplets(vector<vector<int>>& triplets, vector<int>& target) {
        bool matched[3] = {};
        for (const auto& t : triplets) {
            if (t[0] > target[0] || t[1] > target[1] || t[2] > target[2]) {
                continue;
            }
            for (int i = 0; i < 3; ++i) {
                if (t[i] == target[i]) matched[i] = true;
            }
        }
        return matched[0] && matched[1] && matched[2];
    }
};`,
    alternative: {
      name: "Componentwise maximum",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Coverage flags capture exactly what the decision needs. Track the merged values instead if you want to show the best attainable triplet without overshooting.",
      code: `class Solution {
public:
    bool mergeTriplets(vector<vector<int>>& triplets, vector<int>& target) {
        vector<int> best(3, INT_MIN);
        for (const auto& t : triplets) {
            if (t[0] > target[0] || t[1] > target[1] || t[2] > target[2]) {
                continue;
            }
            for (int i = 0; i < 3; ++i) {
                best[i] = max(best[i], t[i]);
            }
        }
        return best == target;
    }
};`,
    },
  },
  "partition-labels": {
    name: "Last-occurrence greedy scan",
    approach: "Record the last occurrence of each lowercase letter. Extend the current partition through every letter's last occurrence and cut as soon as the scan reaches that boundary.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> partitionLabels(string s) {
        int last[26] = {};
        for (int i = 0; i < s.size(); ++i) {
            last[s[i] - 'a'] = i;
        }

        vector<int> lengths;
        int start = 0, end = 0;
        for (int i = 0; i < s.size(); ++i) {
            end = max(end, last[s[i] - 'a']);
            if (i == end) {
                lengths.push_back(end - start + 1);
                start = i + 1;
            }
        }
        return lengths;
    }
};`,
    alternative: {
      name: "Merge letter intervals",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "The greedy scan skips sorting. Merging each letter’s first-to-last span gives a visual proof and still sorts at most 26 intervals.",
      code: `class Solution {
public:
    vector<int> partitionLabels(string s) {
        vector<pair<int, int>> spans(26, {INT_MAX, -1});
        for (int i = 0; i < s.size(); ++i) {
            auto& span = spans[s[i] - 'a'];
            span.first = min(span.first, i);
            span.second = i;
        }
        sort(spans.begin(), spans.end());
        vector<int> lengths;
        int start = 0, end = -1;
        for (auto [left, right] : spans) {
            if (right == -1) break;
            if (left > end && end >= 0) {
                lengths.push_back(end - start + 1);
                start = left;
            }
            end = max(end, right);
        }
        if (end >= 0) lengths.push_back(end - start + 1);
        return lengths;
    }
};`,
    },
  },
  "valid-parenthesis-string": {
    name: "Greedy balance range",
    approach: "Track the minimum and maximum possible counts of unmatched opens, letting each star widen the range. A negative maximum means a close cannot be matched; a final minimum of zero means a balanced choice exists.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool checkValidString(string s) {
        int minOpen = 0, maxOpen = 0;
        for (char ch : s) {
            minOpen += ch == '(' ? 1 : -1;
            maxOpen += ch == ')' ? -1 : 1;
            if (maxOpen < 0) return false;
            minOpen = max(0, minOpen);
        }
        return minOpen == 0;
    }
};`,
    alternative: {
      name: "Two index stacks",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "The balance range avoids storing positions. Use stacks if you need to identify which stars close which unmatched opens.",
      code: `class Solution {
public:
    bool checkValidString(string s) {
        stack<int> opens, stars;
        for (int i = 0; i < s.size(); ++i) {
            if (s[i] == '(') opens.push(i);
            else if (s[i] == '*') stars.push(i);
            else if (!opens.empty()) opens.pop();
            else if (!stars.empty()) stars.pop();
            else return false;
        }
        while (!opens.empty()) {
            if (stars.empty() || stars.top() < opens.top()) return false;
            opens.pop();
            stars.pop();
        }
        return true;
    }
};`,
    },
  },
  "insert-interval": {
    name: "Three-phase linear merge",
    approach: "Sorted, disjoint intervals split into three runs: before the new interval, overlapping it, and after it. Expand both endpoints over the middle run, then append the untouched suffix.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        vector<vector<int>> result;
        int left = newInterval[0], right = newInterval[1];
        int i = 0, n = intervals.size();
        while (i < n && intervals[i][1] < left) {
            result.push_back(intervals[i++]);
        }
        while (i < n && intervals[i][0] <= right) {
            left = min(left, intervals[i][0]);
            right = max(right, intervals[i][1]);
            ++i;
        }
        result.push_back({left, right});
        result.insert(result.end(), intervals.begin() + i, intervals.end());
        return result;
    }
};`,
    alternative: {
      name: "Binary search overlap bounds",
      time: "O(log n + k)",
      space: "O(1)",
      tradeoff: "A linear merge is simpler when most intervals survive. Binary search skips a long overlapping block and only copies the k output intervals.",
      code: `class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        int left = newInterval[0], right = newInterval[1];
        auto first = lower_bound(intervals.begin(), intervals.end(), left,
            [](const auto& interval, int x) { return interval[1] < x; });
        auto after = upper_bound(first, intervals.end(), right,
            [](int x, const auto& interval) { return x < interval[0]; });

        if (first != after) {
            left = min(left, (*first)[0]);
            right = max(right, (*prev(after))[1]);
        }
        vector<vector<int>> result(intervals.begin(), first);
        result.push_back({left, right});
        result.insert(result.end(), after, intervals.end());
        return result;
    }
};`,
    },
  },
  "merge-intervals": {
    name: "Sort and merge",
    approach: "Sort by start time so only the last merged interval can overlap the next one. Extend its end when they overlap or touch; otherwise start a new interval.",
    time: "O(n log n)",
    space: "O(log n)",
    code: `class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());
        vector<vector<int>> merged;
        for (const auto& interval : intervals) {
            if (merged.empty() || interval[0] > merged.back()[1]) {
                merged.push_back(interval);
            } else {
                merged.back()[1] = max(merged.back()[1], interval[1]);
            }
        }
        return merged;
    }
};`,
    alternative: {
      name: "Endpoint sweep",
      time: "O(n log n)",
      space: "O(n)",
      tradeoff: "Sorting intervals directly avoids an extra event list. A sweep also tracks overlap depth; process starts first on ties to merge touching intervals.",
      code: `class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        vector<pair<int, int>> events;
        for (const auto& interval : intervals) {
            events.emplace_back(interval[0], 0);
            events.emplace_back(interval[1], 1);
        }
        sort(events.begin(), events.end());

        vector<vector<int>> result;
        int active = 0, start = 0;
        for (auto [position, isEnd] : events) {
            if (!isEnd) {
                if (active == 0) start = position;
                ++active;
            } else if (--active == 0) {
                result.push_back({start, position});
            }
        }
        return result;
    }
};`,
    },
  },
  "non-overlapping-intervals": {
    name: "Earliest finish greedy",
    approach: "Keep the earliest finishing compatible interval to leave as much room as possible for later ones. Count every rejected interval, treating touching endpoints as compatible.",
    time: "O(n log n)",
    space: "O(log n)",
    code: `class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end(), [](const auto& a, const auto& b) {
            return a[1] < b[1];
        });

        int lastEnd = INT_MIN, removed = 0;
        for (const auto& interval : intervals) {
            if (interval[0] < lastEnd) {
                ++removed;
            } else {
                lastEnd = interval[1];
            }
        }
        return removed;
    }
};`,
    alternative: {
      name: "Start-sorted conflict removal",
      time: "O(n log n)",
      space: "O(log n)",
      tradeoff: "Sorting by finish time avoids revising a choice. If intervals are already sorted by start, keep the smaller end on each conflict and skip the sort.",
      code: `class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());
        int end = INT_MIN, removed = 0;
        for (const auto& interval : intervals) {
            if (interval[0] >= end) {
                end = interval[1];
            } else {
                ++removed;
                end = min(end, interval[1]);
            }
        }
        return removed;
    }
};`,
    },
  },
  "meeting-rooms": {
    name: "Sort and check neighbors",
    approach: "Sort meetings by start time so any conflict will appear between adjacent meetings. A meeting may start exactly when the previous one ends.",
    time: "O(n log n)",
    space: "O(log n)",
    code: `class Solution {
public:
    bool canAttendMeetings(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());
        for (int i = 1; i < intervals.size(); ++i) {
            if (intervals[i][0] < intervals[i - 1][1]) return false;
        }
        return true;
    }
};`,
    alternative: {
      name: "Pairwise conflict check",
      time: "O(n²)",
      space: "O(1)",
      tradeoff: "This slow baseline leaves the schedule untouched. Sorting reduces the checks to adjacent pairs and scales better.",
      code: `class Solution {
public:
    bool canAttendMeetings(vector<vector<int>>& intervals) {
        int n = intervals.size();
        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                int start = max(intervals[i][0], intervals[j][0]);
                int end = min(intervals[i][1], intervals[j][1]);
                if (start < end) return false;
            }
        }
        return true;
    }
};`,
    },
  },
  "meeting-rooms-ii": {
    name: "Endpoint sweep",
    approach: "Sweep starts and ends in time order, processing ends first on ties so a room can be reused immediately. The peak number of simultaneous meetings is the minimum room count.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        vector<pair<int, int>> events;
        for (const auto& meeting : intervals) {
            events.emplace_back(meeting[0], 1);
            events.emplace_back(meeting[1], -1);
        }
        sort(events.begin(), events.end());

        int active = 0, peak = 0;
        for (auto [time, change] : events) {
            active += change;
            peak = max(peak, active);
        }
        return peak;
    }
};`,
    alternative: {
      name: "Room availability min-heap",
      time: "O(n log n)",
      space: "O(n)",
      tradeoff: "A sweep gives the peak count directly. A heap tracks when each room becomes free and can carry room IDs if assignments are needed.",
      code: `class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());
        priority_queue<int, vector<int>, greater<int>> freeAt;
        for (const auto& meeting : intervals) {
            if (!freeAt.empty() && freeAt.top() <= meeting[0]) {
                freeAt.pop();
            }
            freeAt.push(meeting[1]);
        }
        return freeAt.size();
    }
};`,
    },
  },
  "minimum-interval-to-include-each-query": {
    name: "Offline min-heap sweep",
    approach: "Sweep n intervals by start and q queries by value, keeping started intervals in a min-heap ordered by inclusive length. Pop expired candidates from the top until the shortest remaining one covers the query.",
    time: "O(n log n + q log q)",
    space: "O(n + q)",
    code: `class Solution {
public:
    vector<int> minInterval(vector<vector<int>>& intervals, vector<int>& queries) {
        sort(intervals.begin(), intervals.end());
        vector<pair<int, int>> ordered;
        for (int i = 0; i < queries.size(); ++i) {
            ordered.emplace_back(queries[i], i);
        }
        sort(ordered.begin(), ordered.end());

        using Candidate = pair<int, int>; // length, right endpoint
        priority_queue<Candidate, vector<Candidate>, greater<Candidate>> heap;
        vector<int> answer(queries.size(), -1);
        int i = 0;
        for (auto [query, index] : ordered) {
            while (i < intervals.size() && intervals[i][0] <= query) {
                int left = intervals[i][0], right = intervals[i][1];
                heap.emplace(right - left + 1, right);
                ++i;
            }
            while (!heap.empty() && heap.top().second < query) {
                heap.pop();
            }
            if (!heap.empty()) answer[index] = heap.top().first;
        }
        return answer;
    }
};`,
    alternative: {
      name: "Shortest-first ordered set",
      time: "O((n + q) log(n + q))",
      space: "O(q + log n)",
      tradeoff: "The heap sweep uses simple sorted scans. With few queries, store only unanswered queries and erase each one at its first covering interval.",
      code: `class Solution {
public:
    vector<int> minInterval(vector<vector<int>>& intervals, vector<int>& queries) {
        sort(intervals.begin(), intervals.end(), [](const auto& a, const auto& b) {
            return a[1] - a[0] < b[1] - b[0];
        });
        set<pair<int, int>> pending;
        for (int i = 0; i < queries.size(); ++i) {
            pending.emplace(queries[i], i);
        }
        vector<int> answer(queries.size(), -1);
        for (const auto& interval : intervals) {
            if (pending.empty()) break;
            int left = interval[0], right = interval[1];
            auto it = pending.lower_bound({left, 0});
            while (it != pending.end() && it->first <= right) {
                answer[it->second] = right - left + 1;
                it = pending.erase(it);
            }
        }
        return answer;
    }
};`,
    },
  },
  "rotate-image": {
    name: "Transpose and reverse",
    approach: "Transpose across the main diagonal, then reverse each row. Together these operations move (row, col) to (col, n - 1 - row), a clockwise quarter turn.",
    time: "O(n²)",
    space: "O(1)",
    code: `class Solution {
public:
    void rotate(vector<vector<int>>& matrix) {
        int n = matrix.size();
        for (int row = 0; row < n; ++row) {
            for (int col = row + 1; col < n; ++col) {
                swap(matrix[row][col], matrix[col][row]);
            }
        }
        for (auto& row : matrix) {
            reverse(row.begin(), row.end());
        }
    }
};`,
    alternative: {
      name: "Four-way layer rotation",
      time: "O(n²)",
      space: "O(1)",
      tradeoff: "Transpose and reverse is easier to derive. Four-way cycles write each moving cell only once but require careful index arithmetic.",
      code: `class Solution {
public:
    void rotate(vector<vector<int>>& matrix) {
        int n = matrix.size();
        for (int first = 0; first < n / 2; ++first) {
            int last = n - 1 - first;
            for (int col = first; col < last; ++col) {
                int opposite = n - 1 - col;
                int top = matrix[first][col];
                matrix[first][col] = matrix[opposite][first];
                matrix[opposite][first] = matrix[last][opposite];
                matrix[last][opposite] = matrix[col][last];
                matrix[col][last] = top;
            }
        }
    }
};`,
    },
  },
  "spiral-matrix": {
    name: "Shrinking boundaries",
    approach: "Walk the four edges of the unvisited rectangle clockwise, shrinking each boundary after use. Recheck the bounds before walking back to avoid repeating a single remaining row or column.",
    time: "O(mn)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> spiralOrder(vector<vector<int>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return {};
        int top = 0, bottom = matrix.size() - 1;
        int left = 0, right = matrix[0].size() - 1;
        vector<int> order;
        while (top <= bottom && left <= right) {
            for (int col = left; col <= right; ++col) {
                order.push_back(matrix[top][col]);
            }
            ++top;
            for (int row = top; row <= bottom; ++row) {
                order.push_back(matrix[row][right]);
            }
            --right;
            if (top > bottom || left > right) break;

            for (int col = right; col >= left; --col) {
                order.push_back(matrix[bottom][col]);
            }
            --bottom;
            for (int row = bottom; row >= top; --row) {
                order.push_back(matrix[row][left]);
            }
            ++left;
        }
        return order;
    }
};`,
    alternative: {
      name: "Direction simulation",
      time: "O(mn)",
      space: "O(mn)",
      tradeoff: "Boundaries avoid a visited grid. Simulation uses a single movement rule if you prefer turning whenever the next cell is blocked.",
      code: `class Solution {
public:
    vector<int> spiralOrder(vector<vector<int>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return {};
        int rows = matrix.size(), cols = matrix[0].size();
        vector<vector<bool>> seen(rows, vector<bool>(cols));
        int dr[] = {0, 1, 0, -1};
        int dc[] = {1, 0, -1, 0};
        int r = 0, c = 0, dir = 0;
        vector<int> order;
        for (int step = 0; step < rows * cols; ++step) {
            order.push_back(matrix[r][c]);
            seen[r][c] = true;
            int nr = r + dr[dir], nc = c + dc[dir];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || seen[nr][nc]) {
                dir = (dir + 1) % 4;
            }
            r += dr[dir];
            c += dc[dir];
        }
        return order;
    }
};`,
    },
  },
  "set-matrix-zeroes": {
    name: "In-place row and column markers",
    approach: "Save whether the first row and column originally contain zeros, then reuse them as markers for the interior. Apply the markers before clearing the first row or column.",
    time: "O(mn)",
    space: "O(1)",
    code: `class Solution {
public:
    void setZeroes(vector<vector<int>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return;
        int rows = matrix.size(), cols = matrix[0].size();
        bool clearRow = false, clearCol = false;
        for (int c = 0; c < cols; ++c) {
            if (matrix[0][c] == 0) clearRow = true;
        }
        for (int r = 0; r < rows; ++r) {
            if (matrix[r][0] == 0) clearCol = true;
        }

        for (int r = 1; r < rows; ++r) {
            for (int c = 1; c < cols; ++c) {
                if (matrix[r][c] == 0) {
                    matrix[r][0] = matrix[0][c] = 0;
                }
            }
        }
        for (int r = 1; r < rows; ++r) {
            for (int c = 1; c < cols; ++c) {
                if (matrix[r][0] == 0 || matrix[0][c] == 0) {
                    matrix[r][c] = 0;
                }
            }
        }
        if (clearRow) fill(matrix[0].begin(), matrix[0].end(), 0);
        if (clearCol) {
            for (auto& row : matrix) row[0] = 0;
        }
    }
};`,
    alternative: {
      name: "Separate marker arrays",
      time: "O(mn)",
      space: "O(m + n)",
      tradeoff: "Reusing the matrix meets the constant-space follow-up. Separate markers make the first row and column behave like every other cell.",
      code: `class Solution {
public:
    void setZeroes(vector<vector<int>>& matrix) {
        if (matrix.empty()) return;
        int rows = matrix.size(), cols = matrix[0].size();
        vector<bool> clearRow(rows), clearCol(cols);
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (matrix[r][c] == 0) {
                    clearRow[r] = true;
                    clearCol[c] = true;
                }
            }
        }
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (clearRow[r] || clearCol[c]) matrix[r][c] = 0;
            }
        }
    }
};`,
    },
  },
  "happy-number": {
    name: "Floyd’s cycle detection",
    approach: "Repeated digit-square sums eventually enter a cycle, with 1 forming its own cycle. Advance one value once and another twice per round; their meeting point is 1 exactly for happy numbers.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
    int digitSquareSum(int n) {
        int sum = 0;
        while (n > 0) {
            int digit = n % 10;
            sum += digit * digit;
            n /= 10;
        }
        return sum;
    }

public:
    bool isHappy(int n) {
        int slow = n, fast = n;
        do {
            slow = digitSquareSum(slow);
            fast = digitSquareSum(digitSquareSum(fast));
        } while (slow != fast);
        return slow == 1;
    }
};`,
    alternative: {
      name: "Seen-value hash set",
      time: "O(log n) average",
      space: "O(k)",
      tradeoff: "Floyd’s algorithm avoids extra storage. A set of the k distinct values makes the first repetition explicit and computes each transition only once.",
      code: `class Solution {
public:
    bool isHappy(int n) {
        unordered_set<int> seen;
        while (n != 1 && seen.insert(n).second) {
            int next = 0;
            while (n > 0) {
                int digit = n % 10;
                next += digit * digit;
                n /= 10;
            }
            n = next;
        }
        return n == 1;
    }
};`,
    },
  },
  "plus-one": {
    name: "Trailing-nine carry",
    approach: "Turn trailing nines into zeros until a digit can absorb the carry. If every digit was nine, the result needs a new leading one.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> plusOne(vector<int>& digits) {
        for (int i = static_cast<int>(digits.size()) - 1; i >= 0; --i) {
            if (digits[i] < 9) {
                ++digits[i];
                return digits;
            }
            digits[i] = 0;
        }
        vector<int> result(digits.size() + 1, 0);
        result[0] = 1;
        return result;
    }
};`,
    alternative: {
      name: "Explicit carry accumulation",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "The trailing-nine scan stops updating digits as soon as the carry clears. Build the output in reverse to preserve the input or generalize to a larger addend.",
      code: `class Solution {
public:
    vector<int> plusOne(vector<int>& digits) {
        vector<int> result;
        result.reserve(digits.size() + 1);
        int carry = 1;
        for (auto it = digits.rbegin(); it != digits.rend(); ++it) {
            int sum = *it + carry;
            result.push_back(sum % 10);
            carry = sum / 10;
        }
        if (carry) result.push_back(carry);
        reverse(result.begin(), result.end());
        return result;
    }
};`,
    },
  },
  "powx-n": {
    name: "Iterative binary exponentiation",
    approach: "Each bit of the exponent selects a power obtained by repeatedly squaring the base. For negative exponents, invert the base and widen the exponent before negating it so INT_MIN is safe.",
    time: "O(log |n|)",
    space: "O(1)",
    code: `class Solution {
public:
    double myPow(double x, int n) {
        long long exponent = n;
        if (exponent < 0) {
            x = 1.0 / x;
            exponent = -exponent;
        }
        double result = 1.0;
        while (exponent > 0) {
            if (exponent & 1) result *= x;
            x *= x;
            exponent >>= 1;
        }
        return result;
    }
};`,
    alternative: {
      name: "Recursive exponentiation by squaring",
      time: "O(log |n|)",
      space: "O(log |n|)",
      tradeoff: "Iteration avoids a call stack. Recursion mirrors the mathematical recurrence, provided you compute the half power only once.",
      code: `class Solution {
    double power(double x, long long n) {
        if (n == 0) return 1.0;
        double half = power(x, n / 2);
        double square = half * half;
        return n % 2 == 0 ? square : square * x;
    }

public:
    double myPow(double x, int n) {
        long long exponent = n;
        if (exponent < 0) return power(1.0 / x, -exponent);
        return power(x, exponent);
    }
};`,
    },
  },
  "multiply-strings": {
    name: "Grade-school multiplication",
    approach: "For strings of lengths m and n, the product fits in m + n digits. Multiply right to left, adding each digit pair's product at index i + j + 1 and carrying one position left.",
    time: "O(mn)",
    space: "O(m + n)",
    code: `class Solution {
public:
    string multiply(string num1, string num2) {
        int m = num1.size(), n = num2.size();
        vector<int> digits(m + n);
        for (int i = m - 1; i >= 0; --i) {
            for (int j = n - 1; j >= 0; --j) {
                int product = (num1[i] - '0') * (num2[j] - '0');
                int sum = digits[i + j + 1] + product;
                digits[i + j + 1] = sum % 10;
                digits[i + j] += sum / 10;
            }
        }

        string result;
        for (int digit : digits) {
            if (digit == 0 && result.empty()) continue;
            result.push_back('0' + digit);
        }
        return result.empty() ? "0" : result;
    }
};`,
    alternative: {
      name: "Deferred carry propagation",
      time: "O(mn)",
      space: "O(m + n)",
      tradeoff: "Immediate carries keep intermediate values small. Deferring carries separates multiplication from normalization and moves division out of the inner loop.",
      code: `class Solution {
public:
    string multiply(string num1, string num2) {
        int m = num1.size(), n = num2.size();
        vector<int> columns(m + n);
        for (int i = 0; i < m; ++i) {
            for (int j = 0; j < n; ++j) {
                columns[i + j + 1] += (num1[i] - '0') * (num2[j] - '0');
            }
        }
        for (int i = m + n - 1; i > 0; --i) {
            columns[i - 1] += columns[i] / 10;
            columns[i] %= 10;
        }
        string result;
        for (int digit : columns) {
            if (digit || !result.empty()) result.push_back('0' + digit);
        }
        return result.empty() ? "0" : result;
    }
};`,
    },
  },
  "detect-squares": {
    name: "Row-indexed hash counts",
    approach: "Store n distinct points by row, and scan the k distinct points on the query row for nonzero horizontal sides. Check both possible opposite rows and multiply the three corner counts to include duplicates.",
    time: "O(1) add, O(k + 1) count on average",
    space: "O(n)",
    code: `class DetectSquares {
    unordered_map<int, unordered_map<int, int>> rows;

    int frequency(int x, int y) const {
        auto row = rows.find(y);
        if (row == rows.end()) return 0;
        auto point = row->second.find(x);
        return point == row->second.end() ? 0 : point->second;
    }

public:
    DetectSquares() = default;

    void add(vector<int> point) {
        ++rows[point[1]][point[0]];
    }

    int count(vector<int> point) {
        int x = point[0], y = point[1];
        auto row = rows.find(y);
        if (row == rows.end()) return 0;

        int total = 0;
        for (const auto& [otherX, copies] : row->second) {
            int side = abs(otherX - x);
            if (side == 0) continue;
            for (int otherY : {y - side, y + side}) {
                total += copies * frequency(x, otherY) * frequency(otherX, otherY);
            }
        }
        return total;
    }
};`,
    alternative: {
      name: "Dense frequency grid",
      time: "O(U²) setup, O(1) add, O(U) count",
      space: "O(U²)",
      tradeoff: "Row maps scale with stored points. A grid gives deterministic lookups when the coordinate range is small (U = 1001 here).",
      code: `class DetectSquares {
    static constexpr int width = 1001;
    vector<vector<int>> grid;

public:
    DetectSquares() : grid(width, vector<int>(width)) {}

    void add(vector<int> point) {
        ++grid[point[1]][point[0]];
    }

    int count(vector<int> point) {
        int x = point[0], y = point[1], total = 0;
        for (int col = 0; col < width; ++col) {
            if (col == x || grid[y][col] == 0) continue;
            int side = abs(col - x);
            for (int row : {y - side, y + side}) {
                if (row >= 0 && row < width) {
                    total += grid[y][col] * grid[row][x] * grid[row][col];
                }
            }
        }
        return total;
    }
};`,
    },
  },
  "single-number": {
    name: "XOR cancellation",
    approach: "XOR is order-independent and every equal pair cancels to zero. XORing the entire array leaves only the unpaired number.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int unpaired = 0;
        for (int num : nums) unpaired ^= num;
        return unpaired;
    }
};`,
    alternative: {
      name: "Frequency table",
      time: "O(n) average",
      space: "O(n)",
      tradeoff: "XOR meets the constant-space requirement. A frequency table is a baseline if the other numbers can occur an arbitrary number of times.",
      code: `class Solution {
public:
    int singleNumber(vector<int>& nums) {
        unordered_map<int, int> counts;
        for (int num : nums) ++counts[num];
        for (const auto& [num, count] : counts) {
            if (count == 1) return num;
        }
        return -1;
    }
};`,
    },
  },
  "number-of-1-bits": {
    name: "Kernighan’s bit clearing",
    approach: "Subtracting one flips the lowest set bit and every bit below it. AND with the original clears just that set bit, so the loop runs at most 32 times.",
    time: "O(1)",
    space: "O(1)",
    code: `class Solution {
public:
    int hammingWeight(uint32_t n) {
        int ones = 0;
        while (n != 0) {
            n &= n - 1;
            ++ones;
        }
        return ones;
    }
};`,
    alternative: {
      name: "Shift and count",
      time: "O(1)",
      space: "O(1)",
      tradeoff: "Clearing one set bit per step favors sparse inputs. Shifting is straightforward to trace but may visit all 32 positions even for a single high bit.",
      code: `class Solution {
public:
    int hammingWeight(uint32_t n) {
        int ones = 0;
        while (n != 0) {
            ones += n & 1u;
            n >>= 1;
        }
        return ones;
    }
};`,
    },
  },
  "counting-bits": {
    name: "Right-shift DP",
    approach: "Shifting right drops the lowest bit and gives a smaller number whose count is already known. Add the dropped bit to that count.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> countBits(int n) {
        vector<int> ones(n + 1);
        for (int i = 1; i <= n; ++i) {
            ones[i] = ones[i >> 1] + (i & 1);
        }
        return ones;
    }
};`,
    alternative: {
      name: "Clear-lowest-bit DP",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Right-shift DP follows directly from binary notation. Clearing the lowest set bit gives an equally fast recurrence that always adds one.",
      code: `class Solution {
public:
    vector<int> countBits(int n) {
        vector<int> ones(n + 1);
        for (int i = 1; i <= n; ++i) {
            int smaller = i & (i - 1);
            ones[i] = ones[smaller] + 1;
        }
        return ones;
    }
};`,
    },
  },
  "reverse-bits": {
    name: "Shift and append",
    approach: "Read the input from its lowest bit upward, shifting the result left before appending each bit. Process exactly 32 bits so leading zeros are preserved as trailing zeros.",
    time: "O(1)",
    space: "O(1)",
    code: `class Solution {
public:
    uint32_t reverseBits(uint32_t n) {
        uint32_t reversed = 0;
        for (int i = 0; i < 32; ++i) {
            reversed = (reversed << 1) | (n & 1u);
            n >>= 1;
        }
        return reversed;
    }
};`,
    alternative: {
      name: "Parallel bit swaps",
      time: "O(1)",
      space: "O(1)",
      tradeoff: "The shift loop is easier to reproduce. For repeated calls, five fixed swap stages avoid looping over all 32 positions.",
      code: `class Solution {
public:
    uint32_t reverseBits(uint32_t n) {
        n = ((n >> 1) & 0x55555555u) | ((n & 0x55555555u) << 1);
        n = ((n >> 2) & 0x33333333u) | ((n & 0x33333333u) << 2);
        n = ((n >> 4) & 0x0f0f0f0fu) | ((n & 0x0f0f0f0fu) << 4);
        n = ((n >> 8) & 0x00ff00ffu) | ((n & 0x00ff00ffu) << 8);
        return (n >> 16) | (n << 16);
    }
};`,
    },
  },
  "missing-number": {
    name: "XOR cancellation",
    approach: "XOR the indices and n with all array values. Each present number cancels its counterpart in the range from 0 through n, leaving the missing value.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int missingNumber(vector<int>& nums) {
        int n = nums.size();
        int missing = n;
        for (int i = 0; i < n; ++i) {
            missing ^= i ^ nums[i];
        }
        return missing;
    }
};`,
    alternative: {
      name: "Arithmetic series difference",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "XOR avoids arithmetic overflow. The sum formula is intuitive if you widen the operands before multiplying.",
      code: `class Solution {
public:
    int missingNumber(vector<int>& nums) {
        long long n = nums.size();
        long long missing = n * (n + 1) / 2;
        for (int num : nums) missing -= num;
        return static_cast<int>(missing);
    }
};`,
    },
  },
  "sum-of-two-integers": {
    name: "XOR and carry propagation",
    approach: "XOR adds bits without carrying, while AND identifies carries to shift one place left. Repeat on unsigned 32-bit values until no carries remain, avoiding signed shifts.",
    time: "O(1)",
    space: "O(1)",
    code: `class Solution {
public:
    int getSum(int a, int b) {
        uint32_t sum = a, carry = b;
        while (carry != 0) {
            uint32_t nextCarry = (sum & carry) << 1;
            sum ^= carry;
            carry = nextCarry;
        }
        return static_cast<int>(sum);
    }
};`,
    alternative: {
      name: "Bitwise full adder",
      time: "O(1)",
      space: "O(1)",
      tradeoff: "The XOR loop stops once all carries disappear. A full adder traces each of the 32 columns separately, making the carry rule explicit.",
      code: `class Solution {
public:
    int getSum(int a, int b) {
        uint32_t x = a, y = b, result = 0, carry = 0;
        for (uint32_t mask = 1; mask != 0; mask <<= 1) {
            uint32_t left = x & 1u, right = y & 1u;
            if (left ^ right ^ carry) result |= mask;
            carry = (left & right) | ((left ^ right) & carry);
            x >>= 1;
            y >>= 1;
        }
        return static_cast<int>(result);
    }
};`,
    },
  },
  "reverse-integer": {
    name: "Checked digit reversal",
    approach: "Pop signed decimal digits so even INT_MIN needs no absolute value. Before appending each digit, compare against the quotient and remainder of the 32-bit limits to prevent overflow.",
    time: "O(log |x|)",
    space: "O(1)",
    code: `class Solution {
public:
    int reverse(int x) {
        int reversed = 0;
        while (x != 0) {
            int digit = x % 10;
            x /= 10;
            if (reversed > INT_MAX / 10 ||
                (reversed == INT_MAX / 10 && digit > INT_MAX % 10)) {
                return 0;
            }
            if (reversed < INT_MIN / 10 ||
                (reversed == INT_MIN / 10 && digit < INT_MIN % 10)) {
                return 0;
            }
            reversed = reversed * 10 + digit;
        }
        return reversed;
    }
};`,
    alternative: {
      name: "Reverse and parse digits",
      time: "O(log |x|)",
      space: "O(log |x|)",
      tradeoff: "Digit arithmetic avoids allocating a string. If library parsing is allowed, C++17 from_chars detects overflow directly in a 32-bit int.",
      code: `class Solution {
public:
    int reverse(int x) {
        string digits = to_string(x);
        std::reverse(digits.begin() + (x < 0), digits.end());
        int result = 0;
        auto parsed = from_chars(digits.data(), digits.data() + digits.size(), result);
        return parsed.ec == errc{} ? result : 0;
    }
};`,
    },
  },
};

export default greedy;
