const greedy = {
  "maximum-subarray": {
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
  },
  "jump-game": {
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
  },
  "jump-game-ii": {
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
  },
  "gas-station": {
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
  },
  "hand-of-straights": {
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
  },
  "merge-triplets-to-form-target-triplet": {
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
  },
  "partition-labels": {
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
  },
  "valid-parenthesis-string": {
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
  },
  "insert-interval": {
    approach: "Sorted, disjoint intervals split into three runs: before the new interval, overlapping it, and after it. Expand both endpoints over the middle run, then append the untouched suffix.",
    time: "O(n)",
    space: "O(n)",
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
  },
  "merge-intervals": {
    approach: "Sort by start time so only the last merged interval can overlap the next one. Extend its end when they overlap or touch; otherwise start a new interval.",
    time: "O(n log n)",
    space: "O(n)",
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
  },
  "non-overlapping-intervals": {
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
  },
  "meeting-rooms": {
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
  },
  "meeting-rooms-ii": {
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
  },
  "minimum-interval-to-include-each-query": {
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
  },
  "rotate-image": {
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
  },
  "spiral-matrix": {
    approach: "Walk the four edges of the unvisited rectangle clockwise, shrinking each boundary after use. Recheck the bounds before walking back to avoid repeating a single remaining row or column.",
    time: "O(mn)",
    space: "O(mn)",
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
  },
  "set-matrix-zeroes": {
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
  },
  "happy-number": {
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
  },
  "plus-one": {
    approach: "Turn trailing nines into zeros until a digit can absorb the carry. If every digit was nine, the result needs a new leading one.",
    time: "O(n)",
    space: "O(n)",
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
        digits.insert(digits.begin(), 1);
        return digits;
    }
};`,
  },
  "powx-n": {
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
  },
  "multiply-strings": {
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
  },
  "detect-squares": {
    approach: "Store frequencies for n distinct points by row, and try each of the k distinct horizontal neighbors of the query as a side endpoint. Check both possible opposite rows and multiply the three corner counts to include duplicates.",
    time: "O(1) add, O(k) count",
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
  },
  "single-number": {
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
  },
  "number-of-1-bits": {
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
  },
  "counting-bits": {
    approach: "Shifting right drops the lowest bit and gives a smaller number whose count is already known. Add the dropped bit to that count.",
    time: "O(n)",
    space: "O(n)",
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
  },
  "reverse-bits": {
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
  },
  "missing-number": {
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
  },
  "sum-of-two-integers": {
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
  },
  "reverse-integer": {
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
  },
};

export default greedy;
