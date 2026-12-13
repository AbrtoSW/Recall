const arrays = {
  "contains-duplicate": {
    approach: "Insert each number into a set. A failed insertion means the number appeared earlier.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    bool containsDuplicate(vector<int>& nums) {
        unordered_set<int> seen;
        for (int value : nums) {
            if (!seen.insert(value).second) return true;
        }
        return false;
    }
};`,
  },
  "valid-anagram": {
    approach: "Count the letters in the first string, then spend one count per letter in the second. Equal lengths and no negative counts imply an exact match.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool isAnagram(string s, string t) {
        if (s.size() != t.size()) return false;
        int remaining[26] = {};
        for (char letter : s) ++remaining[letter - 'a'];
        for (char letter : t) {
            if (--remaining[letter - 'a'] < 0) return false;
        }
        return true;
    }
};`,
  },
  "two-sum": {
    approach: "Look up the complement before storing the current index. This lets equal values form a pair without ever using the same index twice.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<long long, int> index;
        for (int i = 0; i < nums.size(); ++i) {
            long long complement = static_cast<long long>(target) - nums[i];
            auto match = index.find(complement);
            if (match != index.end()) return {match->second, i};
            index[nums[i]] = i;
        }
        return {};
    }
};`,
  },
  "group-anagrams": {
    approach: "Sorting the letters gives every anagram the same key. Group the n original words by those keys, where k is the maximum word length.",
    time: "O(n · k log k)",
    space: "O(n · k)",
    code: `class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, vector<string>> groups;
        for (const string& word : strs) {
            string key = word;
            sort(key.begin(), key.end());
            groups[key].push_back(word);
        }

        vector<vector<string>> result;
        for (auto& [key, words] : groups) {
            result.push_back(std::move(words));
        }
        return result;
    }
};`,
  },
  "top-k-frequent-elements": {
    approach: "Bucket each distinct number by its frequency, which cannot exceed n. Read buckets from highest to lowest until k numbers have been collected.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {
        unordered_map<int, int> counts;
        for (int value : nums) ++counts[value];

        vector<vector<int>> buckets(nums.size() + 1);
        for (auto [value, count] : counts) {
            buckets[count].push_back(value);
        }

        vector<int> result;
        for (int count = nums.size(); count > 0; --count) {
            for (int value : buckets[count]) {
                result.push_back(value);
                if (result.size() == k) return result;
            }
        }
        return result;
    }
};`,
  },
  "product-of-array-except-self": {
    approach: "Store the product strictly to the left of each index in the output. Multiply by a running right product on the return pass, avoiding division even when zeros occur.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        int n = nums.size();
        vector<int> result(n, 1);
        for (int i = 1; i < n; ++i) {
            result[i] = result[i - 1] * nums[i - 1];
        }

        int suffix = 1;
        for (int i = n - 1; i >= 0; --i) {
            result[i] *= suffix;
            suffix *= nums[i];
        }
        return result;
    }
};`,
  },
  "valid-sudoku": {
    approach: "Track seen digits separately for each row, column and box. Dividing both coordinates by three maps each cell to one of nine boxes on the fixed board.",
    time: "O(1)",
    space: "O(1)",
    code: `class Solution {
public:
    bool isValidSudoku(vector<vector<char>>& board) {
        bool rows[9][9] = {}, cols[9][9] = {}, boxes[9][9] = {};
        for (int row = 0; row < 9; ++row) {
            for (int col = 0; col < 9; ++col) {
                if (board[row][col] == '.') continue;
                int digit = board[row][col] - '1';
                int box = (row / 3) * 3 + col / 3;
                if (rows[row][digit] || cols[col][digit] || boxes[box][digit]) {
                    return false;
                }
                rows[row][digit] = cols[col][digit] = boxes[box][digit] = true;
            }
        }
        return true;
    }
};`,
  },
  "encode-and-decode-strings": {
    approach: "Prefix each string with its byte count and a separator. Reading exactly that many bytes preserves empty strings and embedded separators; n is the encoded length.",
    time: "O(n)",
    space: "O(n)",
    code: `class Codec {
public:
    string encode(vector<string>& strs) {
        string encoded;
        for (const string& word : strs) {
            encoded += to_string(word.size()) + '#';
            encoded += word;
        }
        return encoded;
    }

    vector<string> decode(string s) {
        vector<string> words;
        size_t start = 0;
        while (start < s.size()) {
            size_t separator = s.find('#', start);
            size_t length = stoull(s.substr(start, separator - start));
            start = separator + 1;
            words.push_back(s.substr(start, length));
            start += length;
        }
        return words;
    }
};`,
  },
  "longest-consecutive-sequence": {
    approach: "Start a run only at a value whose predecessor is absent. Iterating over distinct values ensures each run is traversed once, even with duplicates.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        unordered_set<long long> values(nums.begin(), nums.end());
        int longest = 0;
        for (long long start : values) {
            if (values.count(start - 1)) continue;
            int length = 1;
            while (values.count(start + length)) ++length;
            longest = max(longest, length);
        }
        return longest;
    }
};`,
  },
  "valid-palindrome": {
    approach: "Move inward from both ends, skipping non-alphanumeric bytes. Compare the remaining pairs in lowercase without constructing a cleaned string.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool isPalindrome(string s) {
        int left = 0, right = static_cast<int>(s.size()) - 1;
        while (left < right) {
            unsigned char first = s[left], last = s[right];
            if (!isalnum(first)) {
                ++left;
            } else if (!isalnum(last)) {
                --right;
            } else {
                if (tolower(first) != tolower(last)) return false;
                ++left;
                --right;
            }
        }
        return true;
    }
};`,
  },
  "two-sum-ii-input-array-is-sorted": {
    approach: "If the sum of the endpoints is too small, the left value cannot work with any remaining partner. Apply the symmetric rule for a large sum and return one-based indices.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int left = 0, right = static_cast<int>(numbers.size()) - 1;
        while (left < right) {
            long long sum = static_cast<long long>(numbers[left]) + numbers[right];
            if (sum == target) return {left + 1, right + 1};
            if (sum < target) ++left;
            else --right;
        }
        return {};
    }
};`,
  },
  "3sum": {
    approach: "Sort the array and fix each distinct first value, then scan the remaining range with two pointers. Skip repeated endpoint values after a match so each triplet appears once.",
    time: "O(n²)",
    space: "O(log n)",
    code: `class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        vector<vector<int>> result;
        int n = nums.size();
        for (int i = 0; i + 2 < n && nums[i] <= 0; ++i) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;
            int left = i + 1, right = n - 1;
            while (left < right) {
                long long sum = 0LL + nums[i] + nums[left] + nums[right];
                if (sum < 0) {
                    ++left;
                } else if (sum > 0) {
                    --right;
                } else {
                    int low = nums[left], high = nums[right];
                    result.push_back({nums[i], low, high});
                    while (left < right && nums[left] == low) ++left;
                    while (left < right && nums[right] == high) --right;
                }
            }
        }
        return result;
    }
};`,
  },
  "container-with-most-water": {
    approach: "Start with the widest container and move the shorter wall. Keeping that wall while reducing the width cannot improve the area.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxArea(vector<int>& height) {
        int left = 0, right = static_cast<int>(height.size()) - 1;
        int best = 0;
        while (left < right) {
            int level = min(height[left], height[right]);
            best = max(best, level * (right - left));
            if (height[left] <= height[right]) ++left;
            else --right;
        }
        return best;
    }
};`,
  },
  "trapping-rain-water": {
    approach: "Track the highest wall seen from each end. The smaller maximum fixes the water level on its side because the opposite wall is already high enough.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int trap(vector<int>& height) {
        int left = 0, right = static_cast<int>(height.size()) - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (left <= right) {
            leftMax = max(leftMax, height[left]);
            rightMax = max(rightMax, height[right]);
            if (leftMax <= rightMax) {
                water += leftMax - height[left];
                ++left;
            } else {
                water += rightMax - height[right];
                --right;
            }
        }
        return water;
    }
};`,
  },
  "best-time-to-buy-and-sell-stock": {
    approach: "For each sale day, the best purchase price is the lowest price seen so far. Start the profit at zero to allow skipping the trade.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int cheapest = INT_MAX, best = 0;
        for (int price : prices) {
            cheapest = min(cheapest, price);
            best = max(best, price - cheapest);
        }
        return best;
    }
};`,
  },
  "longest-substring-without-repeating-characters": {
    approach: "For each byte, remember the index just after its last occurrence. Jump the left boundary to that index on a repeat, but never move it backward.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        int nextStart[256] = {};
        int left = 0, best = 0;
        for (int right = 0; right < s.size(); ++right) {
            unsigned char current = s[right];
            left = max(left, nextStart[current]);
            nextStart[current] = right + 1;
            best = max(best, right - left + 1);
        }
        return best;
    }
};`,
  },
  "longest-repeating-character-replacement": {
    approach: "The cheapest way to make a window uniform is to keep its most frequent letter. Shrink until at most k other letters remain, checking only 26 counts each time.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int characterReplacement(string s, int k) {
        array<int, 26> counts{};
        int left = 0, best = 0;
        for (int right = 0; right < s.size(); ++right) {
            ++counts[s[right] - 'A'];
            while (right - left + 1 > k + *max_element(counts.begin(), counts.end())) {
                --counts[s[left] - 'A'];
                ++left;
            }
            best = max(best, right - left + 1);
        }
        return best;
    }
};`,
  },
  "permutation-in-string": {
    approach: "Slide a window of length m, the length of s1, over the n characters of s2. Matching all 26 letter counts is equivalent to finding a permutation.",
    time: "O(m + n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        if (s1.size() > s2.size()) return false;
        array<int, 26> target{}, window{};
        size_t width = s1.size();
        for (size_t i = 0; i < width; ++i) {
            ++target[s1[i] - 'a'];
            ++window[s2[i] - 'a'];
        }
        if (window == target) return true;

        for (size_t i = width; i < s2.size(); ++i) {
            --window[s2[i - width] - 'a'];
            ++window[s2[i] - 'a'];
            if (window == target) return true;
        }
        return false;
    }
};`,
  },
  "minimum-window-substring": {
    approach: "Track how many character copies are still missing from the window, letting negative counts represent surplus copies. Once all copies are present, shrink from the left until one is lost.",
    time: "O(m + n)",
    space: "O(1)",
    code: `class Solution {
public:
    string minWindow(string s, string t) {
        if (t.empty() || t.size() > s.size()) return "";
        int need[256] = {};
        for (unsigned char c : t) ++need[c];

        int missing = t.size(), left = 0;
        int bestStart = 0, bestLength = INT_MAX;
        for (int right = 0; right < s.size(); ++right) {
            unsigned char added = s[right];
            if (need[added]-- > 0) --missing;
            while (missing == 0) {
                int length = right - left + 1;
                if (length < bestLength) {
                    bestStart = left;
                    bestLength = length;
                }
                unsigned char removed = s[left++];
                if (++need[removed] > 0) ++missing;
            }
        }
        return bestLength == INT_MAX ? "" : s.substr(bestStart, bestLength);
    }
};`,
  },
  "sliding-window-maximum": {
    approach: "Keep indices in a deque ordered by decreasing value. Expire old indices at the front and discard smaller or equal values at the back because the new value outlasts them.",
    time: "O(n)",
    space: "O(k)",
    code: `class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        deque<int> candidates;
        vector<int> result;
        for (int i = 0; i < nums.size(); ++i) {
            if (!candidates.empty() && candidates.front() <= i - k) {
                candidates.pop_front();
            }
            while (!candidates.empty() && nums[candidates.back()] <= nums[i]) {
                candidates.pop_back();
            }
            candidates.push_back(i);
            if (i >= k - 1) result.push_back(nums[candidates.front()]);
        }
        return result;
    }
};`,
  },
  "valid-parentheses": {
    approach: "Push the expected closing bracket for each opener. Every closer must match the top, and no unmatched brackets may remain at the end.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    bool isValid(string s) {
        stack<char> expected;
        for (char bracket : s) {
            if (bracket == '(') expected.push(')');
            else if (bracket == '[') expected.push(']');
            else if (bracket == '{') expected.push('}');
            else {
                if (expected.empty() || expected.top() != bracket) return false;
                expected.pop();
            }
        }
        return expected.empty();
    }
};`,
  },
  "min-stack": {
    approach: "Store each value alongside the minimum at its depth. Popping restores the previous minimum automatically, so all operations take constant time.",
    time: "O(1)",
    space: "O(n)",
    code: `class MinStack {
    stack<pair<int, int>> entries;

public:
    void push(int val) {
        int minimum = entries.empty() ? val : min(val, getMin());
        entries.emplace(val, minimum);
    }

    void pop() {
        entries.pop();
    }

    int top() {
        return entries.top().first;
    }

    int getMin() {
        return entries.top().second;
    }
};`,
  },
  "evaluate-reverse-polish-notation": {
    approach: "Push numbers and replace the top two values with their result at each operator. Pop the right operand first so subtraction and division preserve order.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    int evalRPN(vector<string>& tokens) {
        stack<int> values;
        for (const string& token : tokens) {
            if (token != "+" && token != "-" && token != "*" && token != "/") {
                values.push(stoi(token));
                continue;
            }
            int right = values.top();
            values.pop();
            int left = values.top();
            values.pop();
            if (token == "+") values.push(left + right);
            else if (token == "-") values.push(left - right);
            else if (token == "*") values.push(left * right);
            else values.push(left / right);
        }
        return values.top();
    }
};`,
  },
  "generate-parentheses": {
    approach: "Backtrack over valid prefixes, adding a closer only when an unmatched opener exists. Each of the Cₙ valid strings (the nth Catalan number) takes O(n) time to copy.",
    time: "O(n · Cₙ)",
    space: "O(n)",
    code: `class Solution {
    void build(int n, int opened, int closed, string& path, vector<string>& result) {
        if (closed == n) {
            result.push_back(path);
            return;
        }
        if (opened < n) {
            path.push_back('(');
            build(n, opened + 1, closed, path, result);
            path.pop_back();
        }
        if (closed < opened) {
            path.push_back(')');
            build(n, opened, closed + 1, path, result);
            path.pop_back();
        }
    }

public:
    vector<string> generateParenthesis(int n) {
        string path;
        vector<string> result;
        build(n, 0, 0, path, result);
        return result;
    }
};`,
  },
  "daily-temperatures": {
    approach: "Keep unresolved days on a stack in nonincreasing temperature order. A warmer day resolves every cooler day on top, and the index difference gives the wait.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        vector<int> wait(temperatures.size(), 0);
        stack<int> pending;
        for (int day = 0; day < temperatures.size(); ++day) {
            while (!pending.empty() && temperatures[pending.top()] < temperatures[day]) {
                int earlier = pending.top();
                pending.pop();
                wait[earlier] = day - earlier;
            }
            pending.push(day);
        }
        return wait;
    }
};`,
  },
  "car-fleet": {
    approach: "Process cars from closest to farthest from the target. A car joins the fleet ahead if it would arrive no later; only a strictly later arrival starts a new fleet.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    int carFleet(int target, vector<int>& position, vector<int>& speed) {
        vector<pair<int, double>> cars;
        for (int i = 0; i < position.size(); ++i) {
            double distance = target - position[i];
            cars.emplace_back(position[i], distance / speed[i]);
        }
        sort(cars.rbegin(), cars.rend());

        int fleets = 0;
        double fleetTime = -1;
        for (auto [start, arrival] : cars) {
            if (arrival > fleetTime) {
                ++fleets;
                fleetTime = arrival;
            }
        }
        return fleets;
    }
};`,
  },
  "largest-rectangle-in-histogram": {
    approach: "Stack increasing heights with the earliest index each can reach. A shorter bar ends taller rectangles and inherits their left boundary; a final zero closes the rest.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        stack<pair<int, int>> bars;
        int n = heights.size(), best = 0;
        for (int i = 0; i <= n; ++i) {
            int height = i == n ? 0 : heights[i];
            int start = i;
            while (!bars.empty() && bars.top().second > height) {
                auto [left, taller] = bars.top();
                bars.pop();
                best = max(best, taller * (i - left));
                start = left;
            }
            if (bars.empty() || bars.top().second < height) {
                bars.emplace(start, height);
            }
        }
        return best;
    }
};`,
  },
  "binary-search": {
    approach: "Keep the target inside an inclusive search interval if it exists. Each comparison either finds the target or rules out the midpoint and one entire side.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0, high = static_cast<int>(nums.size()) - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
};`,
  },
  "search-a-2d-matrix": {
    approach: "Treat the m rows and n columns as one sorted array. Division and remainder by the column count recover the coordinates without copying the matrix.",
    time: "O(log(m · n))",
    space: "O(1)",
    code: `class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        if (matrix.empty() || matrix[0].empty()) return false;
        int rows = matrix.size(), cols = matrix[0].size();
        int low = 0, high = rows * cols - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            int value = matrix[mid / cols][mid % cols];
            if (value == target) return true;
            if (value < target) low = mid + 1;
            else high = mid - 1;
        }
        return false;
    }
};`,
  },
  "koko-eating-bananas": {
    approach: "A faster speed never needs more hours, so binary search for the slowest feasible speed up to the largest pile M. Round up each pile separately because an hour cannot span piles.",
    time: "O(n log M)",
    space: "O(1)",
    code: `class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int low = 1, high = *max_element(piles.begin(), piles.end());
        while (low < high) {
            int speed = low + (high - low) / 2;
            long long hours = 0;
            for (int pile : piles) {
                hours += 1 + (pile - 1) / speed;
            }
            if (hours <= h) high = speed;
            else low = speed + 1;
        }
        return low;
    }
};`,
  },
  "find-minimum-in-rotated-sorted-array": {
    approach: "Compare the midpoint with the right endpoint. A larger midpoint places the minimum strictly to its right; otherwise keep the midpoint as a possible minimum.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
public:
    int findMin(vector<int>& nums) {
        int low = 0, high = static_cast<int>(nums.size()) - 1;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] > nums[high]) low = mid + 1;
            else high = mid;
        }
        return nums[low];
    }
};`,
  },
  "search-in-rotated-sorted-array": {
    approach: "At least one half of a rotated array with distinct elements is sorted. Test whether the target lies in that half's value range to decide which half to keep.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0, high = static_cast<int>(nums.size()) - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) return mid;

            if (nums[low] <= nums[mid]) {
                if (nums[low] <= target && target < nums[mid]) high = mid - 1;
                else low = mid + 1;
            } else {
                if (nums[mid] < target && target <= nums[high]) low = mid + 1;
                else high = mid - 1;
            }
        }
        return -1;
    }
};`,
  },
  "time-based-key-value-store": {
    approach: "Increasing timestamps allow amortized O(1) appends to each key's history. Binary search its n entries for the first timestamp after the query, then return the preceding value.",
    time: "O(log n)",
    space: "O(n)",
    code: `class TimeMap {
    unordered_map<string, vector<pair<int, string>>> history;

public:
    void set(string key, string value, int timestamp) {
        history[key].emplace_back(timestamp, std::move(value));
    }

    string get(string key, int timestamp) {
        auto found = history.find(key);
        if (found == history.end()) return "";
        const auto& entries = found->second;

        int low = 0, high = entries.size();
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (entries[mid].first <= timestamp) low = mid + 1;
            else high = mid;
        }
        return low == 0 ? "" : entries[low - 1].second;
    }
};`,
  },
  "median-of-two-sorted-arrays": {
    approach: "Binary search the shorter array's cut, placing half the combined elements on the left and giving it the extra one for odd totals. When neither left maximum exceeds the opposite right minimum, the boundary values determine the median.",
    time: "O(log(min(m, n)))",
    space: "O(1)",
    code: `class Solution {
public:
    double findMedianSortedArrays(vector<int>& a, vector<int>& b) {
        if (a.size() > b.size()) return findMedianSortedArrays(b, a);
        int m = a.size(), n = b.size();
        int low = 0, high = m;
        while (low <= high) {
            int cutA = low + (high - low) / 2;
            int cutB = (m + n + 1) / 2 - cutA;
            int leftA = cutA == 0 ? INT_MIN : a[cutA - 1];
            int leftB = cutB == 0 ? INT_MIN : b[cutB - 1];
            int rightA = cutA == m ? INT_MAX : a[cutA];
            int rightB = cutB == n ? INT_MAX : b[cutB];

            if (leftA > rightB) {
                high = cutA - 1;
            } else if (leftB > rightA) {
                low = cutA + 1;
            } else {
                double lower = max(leftA, leftB);
                if ((m + n) % 2 == 1) return lower;
                return (lower + min(rightA, rightB)) / 2.0;
            }
        }
        throw invalid_argument("Expected sorted arrays");
    }
};`,
  },
};

export default arrays;
