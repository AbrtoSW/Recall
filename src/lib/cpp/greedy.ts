const greedy = {
  "maximum-subarray": {
    name: "Kadane’s algorithm",
    pattern: "Dynamic Programming",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "At each number, either extend the best subarray ending just before it or start fresh. Track the largest ending sum seen, starting with the first number so all-negative inputs work.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int endingHere = nums[0];
        int best = endingHere;
        for (int num : nums | views::drop(1)) {
            endingHere = max(num, endingHere + num);
            best = max(best, endingHere);
        }
        return best;
    }
};`,
    neetcode: {
      file: "0053-maximum-subarray.cpp",
      name: "Kadane’s algorithm",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both use Kadane’s recurrence. The primary skips the first value with views::drop(1); NeetCode starts an index loop at 1.",
      code: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int curr = nums[0];
        int result = nums[0];

        for (int i = 1; i < ssize(nums); i++) {
            curr = max(curr + nums[i], nums[i]);
            result = max(result, curr);
        }

        return result;
    }
};`,
    },
  },
  "jump-game": {
    name: "Greedy forward reach",
    pattern: "Greedy",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Keep the farthest index reachable from the prefix scanned so far. If the next index lies beyond that boundary, no earlier jump can cross the gap.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool canJump(vector<int>& nums) {
        int farthest = 0;
        for (int i = 0; i < ssize(nums); ++i) {
            if (i > farthest) return false;
            farthest = max(farthest, i + nums[i]);
            if (farthest >= ssize(nums) - 1) return true;
        }
        return true;
    }
};`,
    neetcode: {
      file: "0055-jump-game.cpp",
      name: "Greedy forward reach",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both stop at a gap or once the last index is reachable. The primary returns immediately on success; NeetCode breaks and returns after the loop.",
      code: `class Solution {
public:
    bool canJump(vector<int>& nums) {
        int n = nums.size();
        int reachable = 0;

        for (int i = 0; i < n; i++) {
            if (i > reachable) {
                return false;
            }
            reachable = max(reachable, i + nums[i]);
            if (reachable >= n - 1) {
                break;
            }
        }

        return true;
    }
};`,
    },
  },
  "jump-game-ii": {
    name: "Greedy range expansion",
    pattern: "Greedy",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Scan all positions reachable with the current jump count to find the farthest next landing. Only count another jump when the current range ends, stopping before the last index.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int jump(vector<int>& nums) {
        const int last = ssize(nums) - 1;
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
    neetcode: {
      file: "0045-jump-game-ii.cpp",
      name: "Greedy landing selection",
      time: "O(n)",
      space: "O(1)",
      comparison: "The primary tracks jump boundaries in one scan. NeetCode picks the landing with the farthest next reach, making the path explicit but sometimes revisiting candidates.",
      code: `class Solution {
public:
    int jump(vector<int>& nums) {
        int n = nums.size();
        int result = 0;

        int i = 0;
        while (i < n - 1) {
            if (i + nums[i] >= n - 1) {
                result++;
                break;
            }
            if (nums[i] == 0) return -1;
            int maxIndex = i + 1;
            int maxValue = 0;
            for (int j = i + 1; j < i + 1 + nums[i]; j++) {
                if (j + nums[j] > maxValue) {
                    maxIndex = j;
                    maxValue = j + nums[j];
                }
            }
            i = maxIndex;
            result++;
        }

        return result;
    }
};`,
    },
  },
  "gas-station": {
    name: "Greedy start elimination",
    pattern: "Greedy",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "When the tank goes negative, every start since the last reset also fails because it skips a nonnegative prefix. The remaining candidate works exactly when total gas covers total cost.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
        int start = 0, tank = 0, total = 0;
        for (int i = 0; i < ssize(gas); ++i) {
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
    neetcode: {
      file: "0134-gas-station.cpp",
      name: "Feasibility check and greedy reset",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both discard starts after a deficit. The primary combines feasibility and start selection in one pass; NeetCode checks total fuel first.",
      code: `class Solution {
public:
    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
        int n = gas.size();

        int totalGas = 0;
        int totalCost = 0;
        for (int i = 0; i < n; i++) {
            totalGas += gas[i];
            totalCost += cost[i];
        }
        if (totalGas < totalCost) {
            return -1;
        }

        int total = 0;
        int result = 0;

        for (int i = 0; i < n; i++) {
            total += gas[i] - cost[i];
            if (total < 0) {
                total = 0;
                result = i + 1;
            }
        }

        return result;
    }
};`,
    },
  },
  "hand-of-straights": {
    name: "Ordered frequency map",
    pattern: "Greedy",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0846-hand-of-straights.cpp",
      name: "Ordered frequency map",
      time: "O(n log n)",
      space: "O(n)",
      comparison: "Both start each group at the smallest card. The primary reuses a map iterator for decrement and erase; NeetCode looks up the key repeatedly.",
      code: `class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        int n = hand.size();

        if (n % groupSize != 0) {
            return false;
        }

        map<int, int> m;
        for (int i = 0; i < n; i++) {
            m[hand[i]]++;
        }

        while (!m.empty()) {
            int curr = m.begin()->first;
            for (int i = 0; i < groupSize; i++) {
                if (m[curr + i] == 0) {
                    return false;
                }
                m[curr + i]--;
                if (m[curr + i] < 1) {
                    m.erase(curr + i);
                }
            }
        }

        return true;
    }
};`,
    },
  },
  "merge-triplets-to-form-target-triplet": {
    name: "Greedy coordinate coverage",
    pattern: "Greedy",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Discard triplets that exceed the target anywhere, since a maximum can never undo an overshoot. Among the rest, each target coordinate must be matched at least once.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool mergeTriplets(vector<vector<int>>& triplets, vector<int>& target) {
        array<bool, 3> matched{};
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
    neetcode: {
      file: "1899-merge-triplets-to-form-target-triplet.cpp",
      name: "Matched-index hash set",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both skip triplets that overshoot. NeetCode stores matched indices in a hash set; the primary uses three flags to avoid hashing a fixed set of positions.",
      code: `class Solution {
public:
    bool mergeTriplets(vector<vector<int>>& triplets, vector<int>& target) {
        unordered_set<int> s;

        for (int i = 0; i < ssize(triplets); i++) {
            if (triplets[i][0] > target[0] || triplets[i][1] > target[1] ||
                triplets[i][2] > target[2]) {
                continue;
            }

            for (int j = 0; j < 3; j++) {
                if (triplets[i][j] == target[j]) {
                    s.insert(j);
                }
            }
        }

        return s.size() == 3;
    }
};`,
    },
  },
  "partition-labels": {
    name: "Last-occurrence greedy scan",
    pattern: "Greedy",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Record the last occurrence of each lowercase letter. Extend the current partition through every letter's last occurrence and cut as soon as the scan reaches that boundary.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> partitionLabels(string s) {
        array<int, 26> last{};
        for (int i = 0; i < ssize(s); ++i) {
            last[s[i] - 'a'] = i;
        }

        vector<int> lengths;
        int start = 0, end = 0;
        for (int i = 0; i < ssize(s); ++i) {
            end = max(end, last[s[i] - 'a']);
            if (i == end) {
                lengths.push_back(end - start + 1);
                start = i + 1;
            }
        }
        return lengths;
    }
};`,
    neetcode: {
      file: "0763-partition-labels.cpp",
      name: "Last-occurrence greedy scan",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both cut at the farthest last occurrence. NeetCode counts letters since the last cut; the primary subtracts the starting index when it cuts.",
      code: `class Solution {
public:
    vector<int> partitionLabels(string s) {
        int n = s.size();

        vector<int> lastIndex(26);
        for (int i = 0; i < n; i++) {
            lastIndex[s[i] - 'a'] = i;
        }

        int size = 0;
        int end = 0;

        vector<int> result;

        for (int i = 0; i < n; i++) {
            size++;
            end = max(end, lastIndex[s[i] - 'a']);
            if (i == end) {
                result.push_back(size);
                size = 0;
            }
        }

        return result;
    }
};`,
    },
  },
  "valid-parenthesis-string": {
    name: "Greedy balance range",
    pattern: "Greedy",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0678-valid-parenthesis-string.cpp",
      name: "Two directional scans",
      time: "O(n)",
      space: "O(1)",
      comparison: "The primary maintains both balance bounds in one pass. NeetCode checks prefixes and suffixes separately, treating stars as opens going forward and closes going backward.",
      code: `class Solution {
public:
    bool checkValidString(string s) {
        int n = s.size();

        int balanced = 0;
        for (int i = 0; i < n; i++) {
            if (s[i] == '(' || s[i] == '*') balanced++;
            else balanced--;
            if (balanced < 0) return false;
        }
        if (balanced == 0) return true;

        balanced = 0;
        for (int i = n - 1; i >= 0; i--) {
            if (s[i] == ')' || s[i] == '*') balanced++;
            else balanced--;
            if (balanced < 0) return false;
        }

        return true;
    }
};`,
    },
  },
  "insert-interval": {
    name: "Three-phase linear merge",
    pattern: "Intervals",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Sorted, disjoint intervals split into three runs: before the new interval, overlapping it, and after it. Expand both endpoints over the middle run, then append the untouched suffix.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        vector<vector<int>> result;
        int left = newInterval[0], right = newInterval[1];
        int i = 0, n = ssize(intervals);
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
    neetcode: {
      file: "0057-insert-interval.cpp",
      name: "Single-loop interval insertion",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both exploit sorted, disjoint input. NeetCode expands newInterval in place; the primary uses local endpoints to keep the caller’s interval unchanged.",
      code: `class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        vector<vector<int>> ans;
        int n = intervals.size();
        for (int i = 0; i < n; i++) {
            if (intervals[i][0] > newInterval[1]) {
                ans.push_back(newInterval);
                copy(intervals.begin() + i, intervals.end(), back_inserter(ans));
                return ans;
            } else if (intervals[i][1] < newInterval[0]) {
                ans.push_back(intervals[i]);
            } else {
                newInterval[0] = min(newInterval[0], intervals[i][0]);
                newInterval[1] = max(newInterval[1], intervals[i][1]);
            }
        }
        ans.push_back(newInterval);
        return ans;
    }
};`,
    },
  },
  "merge-intervals": {
    name: "Sort and merge",
    pattern: "Intervals",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Sort by start time so only the last merged interval can overlap the next one. Extend its end when they overlap or touch; otherwise start a new interval.",
    time: "O(n log n)",
    space: "O(log n)",
    code: `class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        ranges::sort(intervals);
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
    neetcode: {
      file: "0056-merge-intervals.cpp",
      name: "Sort and propagate overlaps",
      time: "O(n log n)",
      space: "O(log n)",
      comparison: "Both sort by start time. NeetCode writes each merged span into the next input interval; the primary updates only the output after sorting.",
      code: `class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        int n = intervals.size();
        if (n <= 1) {
            return intervals;
        }

        sort(intervals.begin(), intervals.end(), [](const auto& a, const auto& b) {
            return a[0] < b[0];
        });

        vector<vector<int>> result;

        int i = 0;
        while (i < n - 1) {
            if (intervals[i][1] >= intervals[i + 1][0]) {
                intervals[i + 1][0] = intervals[i][0];
                intervals[i + 1][1] = max(intervals[i][1], intervals[i + 1][1]);
            } else {
                result.push_back(intervals[i]);
            }
            i++;
        }
        result.push_back(intervals[i]);

        return result;
    }
};`,
    },
  },
  "non-overlapping-intervals": {
    name: "Earliest finish greedy",
    pattern: "Intervals",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Keep the earliest finishing compatible interval to leave as much room as possible for later ones. Count every rejected interval, treating touching endpoints as compatible.",
    time: "O(n log n)",
    space: "O(log n)",
    code: `class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        ranges::sort(intervals, {}, [](const auto& interval) { return interval[1]; });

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
    neetcode: {
      file: "0435-non-overlapping-intervals.cpp",
      name: "Start-sorted conflict removal",
      time: "O(n log n)",
      space: "O(log n)",
      comparison: "The primary sorts by finish time so each accepted interval stays fixed. NeetCode sorts by start and keeps the earlier end when two intervals conflict.",
      code: `class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        if (intervals.empty()) return 0;
        sort(intervals.begin(), intervals.end());
        int prevEnd = intervals[0][1];
        int count = 0;
        for (int i = 1; i < ssize(intervals); i++) {
            if (prevEnd > intervals[i][0]) {
                count++;
                prevEnd = min(prevEnd, intervals[i][1]);
            } else {
                prevEnd = intervals[i][1];
            }
        }
        return count;
    }
};`,
    },
  },
  "meeting-rooms": {
    name: "Sort and check neighbors",
    pattern: "Intervals",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Sort meetings by start time so any conflict will appear between adjacent meetings. A meeting may start exactly when the previous one ends.",
    time: "O(n log n)",
    space: "O(log n)",
    code: `class Solution {
public:
    bool canAttendMeetings(vector<vector<int>>& intervals) {
        ranges::sort(intervals);
        for (int i = 1; i < ssize(intervals); ++i) {
            if (intervals[i][0] < intervals[i - 1][1]) return false;
        }
        return true;
    }
};`,
    neetcode: {
      file: "0252-meeting-rooms.cpp",
      name: "Sort and check neighbors",
      time: "O(n log n)",
      space: "O(log n)",
      comparison: "Both sort and check adjacent meetings. The primary starts at the second meeting, so it needs no separate empty-input check like NeetCode’s.",
      code: `class Solution {
public:
    bool canAttendMeetings(vector<vector<int>>& intervals) {
        if (intervals.empty()) {
            return true;
        }

        sort(intervals.begin(), intervals.end());
        for (int i = 0; i < ssize(intervals) - 1; i++) {
            if (intervals[i][1] > intervals[i + 1][0]) {
                return false;
            }
        }
        return true;
    }
};`,
    },
  },
  "meeting-rooms-ii": {
    name: "Endpoint sweep",
    pattern: "Intervals",
    sources: ["neetcode-best", "interview-consensus"],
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
        ranges::sort(events);

        int active = 0, peak = 0;
        for (auto [time, change] : events) {
            active += change;
            peak = max(peak, active);
        }
        return peak;
    }
};`,
    neetcode: {
      file: "0253-meeting-rooms-ii.cpp",
      name: "Room availability min-heap",
      time: "O(n log n)",
      space: "O(n)",
      comparison: "The primary sweeps events without reordering meetings. NeetCode sorts the input and keeps one end time per allocated room, making it easy to add room IDs.",
      code: `class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        if (intervals.empty()) return 0;
        sort(intervals.begin(), intervals.end());

        priority_queue<int, vector<int>, greater<int>> pq;
        pq.push(intervals[0][1]);

        for (int i = 1; i < ssize(intervals); i++) {
            if (intervals[i][0] >= pq.top()) {
                pq.pop();
            }

            pq.push(intervals[i][1]);
        }

        return pq.size();
    }
};`,
    },
  },
  "minimum-interval-to-include-each-query": {
    name: "Offline min-heap sweep",
    pattern: "Heap",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Sweep n intervals by start and q queries by value, keeping started intervals in a min-heap ordered by inclusive length. Pop expired candidates from the top until the shortest remaining one covers the query.",
    time: "O(n log n + q log q)",
    space: "O(n + q)",
    code: `class Solution {
public:
    vector<int> minInterval(vector<vector<int>>& intervals, vector<int>& queries) {
        ranges::sort(intervals);
        vector<pair<int, int>> ordered;
        for (int i = 0; i < ssize(queries); ++i) {
            ordered.emplace_back(queries[i], i);
        }
        ranges::sort(ordered);

        using Candidate = pair<int, int>; // length, right endpoint
        priority_queue<Candidate, vector<Candidate>, greater<Candidate>> heap;
        vector<int> answer(queries.size(), -1);
        int i = 0;
        for (auto [query, index] : ordered) {
            while (i < ssize(intervals) && intervals[i][0] <= query) {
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
    neetcode: {
      file: "1851-minimum-interval-to-include-each-query.cpp",
      name: "Min-heap sweep and query map",
      time: "O(n log n + q log q) average",
      space: "O(n + q)",
      comparison: "Both sweep sorted queries with a min-heap. NeetCode maps query values to answers; the primary carries original indices to avoid hashing and write answers directly.",
      code: `class Solution {
public:
    vector<int> minInterval(vector<vector<int>>& intervals, vector<int>& queries) {
        vector<int> sortedQueries = queries;

        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;

        unordered_map<int, int> m;

        sort(intervals.begin(), intervals.end());
        sort(sortedQueries.begin(), sortedQueries.end());

        vector<int> result;

        int i = 0;
        for (int j = 0; j < ssize(sortedQueries); j++) {
            int query = sortedQueries[j];

            while (i < ssize(intervals) && intervals[i][0] <= query) {
                int left = intervals[i][0];
                int right = intervals[i][1];
                pq.push({right - left + 1, right});
                i++;
            }

            while (!pq.empty() && pq.top().second < query) {
                pq.pop();
            }

            if (!pq.empty()) {
                m[query] = pq.top().first;
            } else {
                m[query] = -1;
            }
        }

        for (int j = 0; j < ssize(queries); j++) {
            result.push_back(m[queries[j]]);
        }
        return result;
    }
};`,
    },
  },
  "rotate-image": {
    name: "Transpose and reverse",
    pattern: "Math",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Transpose across the main diagonal, then reverse each row. Together these operations move (row, col) to (col, n - 1 - row), a clockwise quarter turn.",
    time: "O(n²)",
    space: "O(1)",
    code: `class Solution {
public:
    void rotate(vector<vector<int>>& matrix) {
        const int n = ssize(matrix);
        for (int row = 0; row < n; ++row) {
            for (int col = row + 1; col < n; ++col) {
                swap(matrix[row][col], matrix[col][row]);
            }
        }
        for (auto& row : matrix) {
            ranges::reverse(row);
        }
    }
};`,
    neetcode: {
      file: "0048-rotate-image.cpp",
      name: "Row-wise transpose and reverse",
      time: "O(n²)",
      space: "O(1)",
      comparison: "Both transpose and reverse rows. NeetCode reverses each row as soon as its swaps finish; the primary separates the two transformations and skips diagonal self-swaps.",
      code: `class Solution {
public:
    void rotate(vector<vector<int>>& matrix) {
        int n = matrix.size();
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                swap(matrix[i][j], matrix[j][i]);
            }
            reverse(matrix[i].begin(), matrix[i].end());
        }
    }
};`,
    },
  },
  "spiral-matrix": {
    name: "Shrinking boundaries",
    pattern: "Math",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0054-spiral-matrix.cpp",
      name: "Shrinking boundaries",
      time: "O(mn)",
      space: "O(1)",
      comparison: "Both peel off rectangular layers. NeetCode guards the last two edges separately; the primary stops as soon as either dimension is exhausted.",
      code: `class Solution {
public:
    vector<int> spiralOrder(vector<vector<int>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return {};
        int left = 0;
        int top = 0;
        int right = matrix[0].size() - 1;
        int bottom = matrix.size() - 1;

        vector<int> result;

        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; j++) {
                result.push_back(matrix[top][j]);
            }
            top++;

            for (int i = top; i <= bottom; i++) {
                result.push_back(matrix[i][right]);
            }
            right--;

            if (top <= bottom) {
                for (int j = right; j >= left; j--) {
                    result.push_back(matrix[bottom][j]);
                }
            }
            bottom--;

            if (left <= right) {
                for (int i = bottom; i >= top; i--) {
                    result.push_back(matrix[i][left]);
                }
            }
            left++;
        }

        return result;
    }
};`,
    },
  },
  "set-matrix-zeroes": {
    name: "In-place row and column markers",
    pattern: "Math",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Save whether the first row and column originally contain zeros, then reuse them as markers for the interior. Apply the markers before clearing the first row or column.",
    time: "O(mn)",
    space: "O(1)",
    code: `class Solution {
public:
    void setZeroes(vector<vector<int>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return;
        const int rows = ssize(matrix), cols = ssize(matrix[0]);
        bool clearRow = ranges::any_of(matrix[0], [](int x) { return x == 0; });
        bool clearCol = ranges::any_of(matrix, [](const auto& row) { return row[0] == 0; });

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
        if (clearRow) ranges::fill(matrix[0], 0);
        if (clearCol) {
            for (auto& row : matrix) row[0] = 0;
        }
    }
};`,
    neetcode: {
      file: "0073-set-matrix-zeroes.cpp",
      name: "In-place row and column markers",
      time: "O(mn)",
      space: "O(1)",
      comparison: "Both reserve the first row and column for markers. NeetCode scans them with explicit loops; the primary uses range algorithms to express the same checks.",
      code: `class Solution {
public:
    void setZeroes(vector<vector<int>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return;
        int m = matrix.size();
        int n = matrix[0].size();

        bool isFirstRowZero = false;
        bool isFirstColZero = false;

        for (int i = 0; i < m; i++) {
            if (matrix[i][0] == 0) {
                isFirstColZero = true;
                break;
            }
        }

        for (int j = 0; j < n; j++) {
            if (matrix[0][j] == 0) {
                isFirstRowZero = true;
                break;
            }
        }

        for (int i = 1; i < m; i++) {
            for (int j = 1; j < n; j++) {
                if (matrix[i][j] == 0) {
                    matrix[i][0] = 0;
                    matrix[0][j] = 0;
                }
            }
        }

        for (int i = 1; i < m; i++) {
            for (int j = 1; j < n; j++) {
                if (matrix[i][0] == 0 || matrix[0][j] == 0) {
                    matrix[i][j] = 0;
                }
            }
        }

        if (isFirstColZero) {
            for (int i = 0; i < m; i++) {
                matrix[i][0] = 0;
            }
        }

        if (isFirstRowZero) {
            for (int j = 0; j < n; j++) {
                matrix[0][j] = 0;
            }
        }
    }
};`,
    },
  },
  "happy-number": {
    name: "Floyd’s cycle detection",
    pattern: "Math",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0202-happy-number.cpp",
      name: "Floyd’s cycle detection",
      time: "O(log n)",
      space: "O(1)",
      comparison: "NeetCode starts the fast pointer one step ahead and stops early at 1. The primary starts both pointers together and checks their meeting value.",
      code: `class Solution {
public:
    bool isHappy(int n) {
        int slow = n;
        int fast = getNext(n);

        while (slow != fast && fast != 1) {
            slow = getNext(slow);
            fast = getNext(getNext(fast));
        }

        if (fast == 1) {
            return true;
        }
        return false;
    }
private:
    int getNext(int n) {
        int sum = 0;
        while (n > 0) {
            int digit = n % 10;
            n /= 10;
            sum += pow(digit, 2);
        }
        return sum;
    }
};`,
    },
  },
  "plus-one": {
    name: "Trailing-nine carry",
    pattern: "Math",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Turn trailing nines into zeros until a digit can absorb the carry. If every digit was nine, the result needs a new leading one.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> plusOne(vector<int>& digits) {
        for (int i = ssize(digits) - 1; i >= 0; --i) {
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
    neetcode: {
      file: "0066-plus-one.cpp",
      name: "Trailing-nine carry",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both reset trailing nines. For all nines, NeetCode reuses the first digit and appends a zero; the primary builds a fresh output with a leading one.",
      code: `class Solution {
public:
    vector<int> plusOne(vector<int>& digits) {
        if (digits.empty()) return {1};
        for (int i = ssize(digits) - 1; i >= 0; i--) {
            if (digits[i] < 9) {
                digits[i]++;
                return digits;
            }
            digits[i] = 0;
        }

        digits[0] = 1;
        digits.push_back(0);
        return digits;
    }
};`,
    },
  },
  "powx-n": {
    name: "Iterative binary exponentiation",
    pattern: "Math",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0050-powx-n.cpp",
      name: "Iterative binary exponentiation",
      time: "O(log |n|)",
      space: "O(1)",
      comparison: "Both square the base and halve the exponent. For negative powers the primary inverts the base first; NeetCode takes the reciprocal at the end.",
      code: `class Solution {
public:
    double myPow(double x, int n) {
        long long exponent = abs(static_cast<long long>(n));
        long double curr = x;
        long double result = 1.0;

        for (long long i = exponent; i > 0; i /= 2) {
            if (i % 2 == 1) {
                result *= curr;
            }
            curr *= curr;
        }

        if (n < 0) {
            return 1.0 / result;
        }
        return result;
    }
};`,
    },
  },
  "multiply-strings": {
    name: "Grade-school multiplication",
    pattern: "Math",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0043-multiply-strings.cpp",
      name: "In-string multiplication",
      time: "O(mn)",
      space: "O(m + n)",
      comparison: "Both propagate carries right to left. NeetCode accumulates directly in a string and extracts a substring; the primary uses integers so intermediate carries are easier to inspect.",
      code: `class Solution {
public:
    string multiply(string num1, string num2) {
        int m = num1.size();
        int n = num2.size();

        string result(m + n, '0');

        for (int i = m - 1; i >= 0; i--) {
            for (int j = n - 1; j >= 0; j--) {
                int sum = (num1[i] - '0') * (num2[j] - '0') + (result[i + j + 1] - '0');
                result[i + j + 1] = sum % 10 + '0';
                result[i + j] += sum / 10;
            }
        }

        for (int i = 0; i < m + n; i++) {
            if (result[i] != '0') {
                return result.substr(i);
            }
        }
        return "0";
    }
};`,
    },
  },
  "detect-squares": {
    name: "Row-indexed hash counts",
    pattern: "Math",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "2013-detect-squares.cpp",
      name: "Diagonal enumeration",
      time: "O(1) add, O(n + 1) count on average",
      space: "O(n)",
      comparison: "NeetCode scans all n stored points for opposite corners. The primary checks only the k points on the query row, which helps when points span many rows.",
      code: `class DetectSquares {
public:
    DetectSquares() = default;

    void add(vector<int> point) {
        points[point[0]][point[1]]++;
    }

    int count(vector<int> point) {
        int x1 = point[0];
        int y1 = point[1];

        int result = 0;

        for (auto x = points.begin(); x != points.end(); x++) {
            const auto& yPoints = x->second;
            for (auto y = yPoints.begin(); y != yPoints.end(); y++) {
                int x3 = x->first;
                int y3 = y->first;

                if (abs(x3 - x1) == 0 || abs(x3 - x1) != abs(y3 - y1)) {
                    continue;
                }

                if (points.contains(x1) && points.at(x1).contains(y3) && yPoints.contains(y1)) {
                    result += y->second * points.at(x1).at(y3) * yPoints.at(y1);
                }
            }
        }

        return result;
    }
private:
    unordered_map<int, unordered_map<int, int>> points;
};`,
    },
  },
  "single-number": {
    name: "XOR cancellation",
    pattern: "Bit Manipulation",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0136-single-number.cpp",
      name: "XOR cancellation",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both XOR every value exactly once. The primary uses a range loop because it needs only the values; NeetCode indexes the array.",
      code: `class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int result = 0;

        for (int i = 0; i < ssize(nums); i++) {
            result = result ^ nums[i];
        }

        return result;
    }
};`,
    },
  },
  "number-of-1-bits": {
    name: "Standard popcount",
    pattern: "Bit Manipulation",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Use std::popcount from <bit> to count the ones in the unsigned 32-bit input. The fixed word width makes this constant time.",
    time: "O(1)",
    space: "O(1)",
    code: `class Solution {
public:
    int hammingWeight(uint32_t n) {
        return std::popcount(n);
    }
};`,
    neetcode: {
      file: "0191-number-of-1-bits.cpp",
      name: "Kernighan’s bit clearing",
      time: "O(1)",
      space: "O(1)",
      comparison: "The primary uses the standard popcount operation. If library bit counts are off limits, NeetCode’s loop clears one set bit per iteration.",
      code: `class Solution {
public:
    int hammingWeight(uint32_t n) {
        unsigned int count = 0;

        while (n) {
            ++count;
            n = n & (n - 1);
        }

        return count;
    }
};`,
    },
  },
  "counting-bits": {
    name: "Right-shift DP",
    pattern: "Bit Manipulation",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0338-counting-bits.cpp",
      name: "Right-shift DP",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both add the low bit to the count for i shifted right. NeetCode explicitly fills the vector with zeros; the primary relies on default zero initialization.",
      code: `class Solution {
public:
    vector<int> countBits(int n) {
        vector<int> result(n + 1, 0);

        for (int i = 1; i <= n; i++) {
            result[i] = result[i >> 1] + (i & 1);
        }

        return result;
    }
};`,
    },
  },
  "reverse-bits": {
    name: "Shift and append",
    pattern: "Bit Manipulation",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0190-reverse-bits.cpp",
      name: "Shift and append",
      time: "O(1)",
      space: "O(1)",
      comparison: "Both process all 32 bits. NeetCode separates the left shift and OR into two statements; the primary combines them in one expression.",
      code: `class Solution {
public:
    uint32_t reverseBits(uint32_t n) {
        uint32_t result = 0;

        for (int i = 0; i < 32; i++) {
            result <<= 1;
            result |= n & 1;
            n >>= 1;
        }

        return result;
    }
};`,
    },
  },
  "missing-number": {
    name: "XOR cancellation",
    pattern: "Bit Manipulation",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "XOR the indices and n with all array values. Each present number cancels its counterpart in the range from 0 through n, leaving the missing value.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int missingNumber(vector<int>& nums) {
        const int n = ssize(nums);
        int missing = n;
        for (int i = 0; i < n; ++i) {
            missing ^= i ^ nums[i];
        }
        return missing;
    }
};`,
    neetcode: {
      file: "0268-missing-number.cpp",
      name: "XOR cancellation",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both seed the XOR with n because the indices stop at n − 1. NeetCode uses size() and the primary uses ssize(), but the cancellation is identical.",
      code: `class Solution {
public:
    int missingNumber(vector<int>& nums) {
        int n = nums.size();
        int result = n;
        for (int i = 0; i < n; i++) {
            result ^= i ^ nums[i];
        }
        return result;
    }
};`,
    },
  },
  "sum-of-two-integers": {
    name: "XOR and carry propagation",
    pattern: "Bit Manipulation",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0371-sum-of-two-integers.cpp",
      name: "XOR and carry propagation",
      time: "O(1)",
      space: "O(1)",
      comparison: "Both move carries left until none remain. NeetCode casts the carry before shifting; the primary uses unsigned values throughout the loop.",
      code: `class Solution {
public:
    int getSum(int a, int b) {
        while (b != 0) {
            int carry = a & b;
            a = a ^ b;
            b = (unsigned)carry << 1;
        }
        return a;
    }
};`,
    },
  },
  "reverse-integer": {
    name: "Checked digit reversal",
    pattern: "Bit Manipulation",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0007-reverse-integer.cpp",
      name: "Checked digit reversal",
      time: "O(log |x|)",
      space: "O(1)",
      comparison: "Both test for overflow before multiplying by ten. NeetCode uses 7 and −8 as the final digit limits; the primary derives them from INT_MAX and INT_MIN.",
      code: `class Solution {
public:
    int reverse(int x) {
        int rev = 0;
        while (x != 0) {
            int temp = x % 10;
            x /= 10;
            if (rev > INT_MAX / 10 || (rev == INT_MAX / 10 && temp > 7)) {
                return 0;
            }
            if (rev < INT_MIN / 10 || (rev == INT_MIN / 10 && temp < -8)) {
                return 0;
            }
            rev = rev * 10 + temp;
        }
        return rev;
    }
};`,
    },
  },
};

export default greedy;
