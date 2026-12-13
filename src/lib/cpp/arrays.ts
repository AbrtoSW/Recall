const arrays = {
  "contains-duplicate": {
    name: "One-pass hash set",
    approach: "Insert each number into a set. A failed insertion means the number appeared earlier.",
    time: "O(n) average",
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
    alternative: {
      name: "Sort and compare neighbors",
      time: "O(n log n)",
      space: "O(log n)",
      tradeoff: "A set can stop at the first duplicate without reordering the input. Sort when memory is tight and mutation is allowed.",
      code: `class Solution {
public:
    bool containsDuplicate(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        for (int i = 1; i < nums.size(); ++i) {
            if (nums[i] == nums[i - 1]) return true;
        }
        return false;
    }
};`,
    },
  },
  "valid-anagram": {
    name: "Letter counts",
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
    alternative: {
      name: "Sort both strings",
      time: "O(n log n)",
      space: "O(log n)",
      tradeoff: "Counting is linear for lowercase letters. Sorting works unchanged for arbitrary bytes and needs no alphabet mapping.",
      code: `class Solution {
public:
    bool isAnagram(string s, string t) {
        if (s.size() != t.size()) return false;
        sort(s.begin(), s.end());
        sort(t.begin(), t.end());
        return s == t;
    }
};`,
    },
  },
  "two-sum": {
    name: "One-pass hash map",
    approach: "Look up the complement before storing the current index. This lets equal values form a pair without ever using the same index twice.",
    time: "O(n) average",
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
    alternative: {
      name: "Pairwise scan",
      time: "O(n²)",
      space: "O(1)",
      tradeoff: "Checking every pair uses no extra storage but gets slow on large arrays. The hash map replaces each inner scan with one lookup.",
      code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        for (int i = 0; i < nums.size(); ++i) {
            for (int j = i + 1; j < nums.size(); ++j) {
                if (0LL + nums[i] + nums[j] == target) return {i, j};
            }
        }
        return {};
    }
};`,
    },
  },
  "group-anagrams": {
    name: "Sorted word keys",
    approach: "Sorting the letters gives every anagram the same key. Group n words by those keys, where k is the longest word length and g is the number of groups.",
    time: "O(n · k log k) average",
    space: "O(g · k)",
    code: `class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, size_t> groupIndex;
        vector<vector<string>> result;
        for (const string& word : strs) {
            string key = word;
            sort(key.begin(), key.end());
            auto [it, inserted] = groupIndex.emplace(key, result.size());
            if (inserted) result.emplace_back();
            result[it->second].push_back(word);
        }
        return result;
    }
};`,
    alternative: {
      name: "Letter-frequency keys",
      time: "O(n · k) average",
      space: "O(g log k)",
      tradeoff: "Sorted keys are easy to explain and work for any byte alphabet. For long lowercase words, count letters to avoid sorting each word.",
      code: `class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, size_t> groupIndex;
        vector<vector<string>> result;
        for (const string& word : strs) {
            int counts[26] = {};
            for (char c : word) ++counts[c - 'a'];
            string key;
            for (int count : counts) key += '#' + to_string(count);

            auto [it, inserted] = groupIndex.emplace(key, result.size());
            if (inserted) result.emplace_back();
            result[it->second].push_back(word);
        }
        return result;
    }
};`,
    },
  },
  "top-k-frequent-elements": {
    name: "Frequency buckets",
    approach: "Bucket the u distinct numbers by frequency, which cannot exceed n. Read buckets from highest to lowest until k numbers have been collected.",
    time: "O(n) average",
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
    alternative: {
      name: "Size-k min-heap",
      time: "O(n + u log(k + 1)) average",
      space: "O(u + k)",
      tradeoff: "Buckets avoid heap maintenance and give linear average time. A heap saves space when the input has many repeats and k is small.",
      code: `class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {
        unordered_map<int, int> counts;
        for (int value : nums) ++counts[value];

        using Entry = pair<int, int>;
        priority_queue<Entry, vector<Entry>, greater<Entry>> best;
        for (auto [value, count] : counts) {
            best.emplace(count, value);
            if (best.size() > k) best.pop();
        }

        vector<int> result;
        while (!best.empty()) {
            result.push_back(best.top().second);
            best.pop();
        }
        return result;
    }
};`,
    },
  },
  "product-of-array-except-self": {
    name: "Running prefix and suffix",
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
    alternative: {
      name: "Separate product arrays",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Two arrays make the left and right products explicit. Reusing the output and one running product removes both allocations.",
      code: `class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        int n = nums.size();
        vector<int> left(n, 1), right(n, 1);
        for (int i = 1; i < n; ++i) {
            left[i] = left[i - 1] * nums[i - 1];
        }
        for (int i = n - 2; i >= 0; --i) {
            right[i] = right[i + 1] * nums[i + 1];
        }

        vector<int> result(n);
        for (int i = 0; i < n; ++i) result[i] = left[i] * right[i];
        return result;
    }
};`,
    },
  },
  "valid-sudoku": {
    name: "Row, column and box tables",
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
    alternative: {
      name: "Digit bitmasks",
      time: "O(1)",
      space: "O(1)",
      tradeoff: "Boolean tables show each constraint directly. Bitmasks pack the same state into fewer bytes if you are comfortable with bit operations.",
      code: `class Solution {
public:
    bool isValidSudoku(vector<vector<char>>& board) {
        int rows[9] = {}, cols[9] = {}, boxes[9] = {};
        for (int row = 0; row < 9; ++row) {
            for (int col = 0; col < 9; ++col) {
                if (board[row][col] == '.') continue;
                int bit = 1 << (board[row][col] - '1');
                int box = (row / 3) * 3 + col / 3;
                if ((rows[row] | cols[col] | boxes[box]) & bit) return false;
                rows[row] |= bit;
                cols[col] |= bit;
                boxes[box] |= bit;
            }
        }
        return true;
    }
};`,
    },
  },
  "encode-and-decode-strings": {
    name: "Decimal length prefixes",
    approach: "Prefix each string with its byte count and a separator. Reading exactly that many bytes preserves empty strings and embedded separators; n is the encoded length.",
    time: "O(n)",
    space: "O(1)",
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
            size_t length = 0;
            while (s[start] != '#') {
                length = length * 10 + (s[start] - '0');
                ++start;
            }
            ++start;
            words.emplace_back(s, start, length);
            start += length;
        }
        return words;
    }
};`,
    alternative: {
      name: "Escaped delimiters",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "A length prefix lets the decoder jump over each payload. Escaping avoids numeric parsing but requires inspecting every payload byte for special characters.",
      code: `class Codec {
public:
    string encode(vector<string>& strs) {
        string encoded;
        for (const string& word : strs) {
            for (char c : word) {
                if (c == '/' || c == '|') encoded += '/';
                encoded += c;
            }
            encoded += '|';
        }
        return encoded;
    }

    vector<string> decode(string s) {
        vector<string> words;
        size_t i = 0;
        while (i < s.size()) {
            words.emplace_back();
            while (s[i] != '|') {
                if (s[i] == '/') ++i;
                words.back() += s[i++];
            }
            ++i;
        }
        return words;
    }
};`,
    },
  },
  "longest-consecutive-sequence": {
    name: "Hash set and run starts",
    approach: "Start a run only at a value whose predecessor is absent. Iterating over distinct values ensures each run is traversed once, even with duplicates.",
    time: "O(n) average",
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
    alternative: {
      name: "Sort and scan runs",
      time: "O(n log n)",
      space: "O(log n)",
      tradeoff: "Sorting saves the set but reorders the array and misses the linear-time target. Use it only if that constraint is relaxed.",
      code: `class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        if (nums.empty()) return 0;
        sort(nums.begin(), nums.end());
        int run = 1, longest = 1;
        for (int i = 1; i < nums.size(); ++i) {
            if (nums[i] == nums[i - 1]) continue;
            if (nums[i] == nums[i - 1] + 1LL) ++run;
            else run = 1;
            longest = max(longest, run);
        }
        return longest;
    }
};`,
    },
  },
  "valid-palindrome": {
    name: "Inward two pointers",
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
    alternative: {
      name: "Normalize then compare",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Building a clean string separates filtering from comparison. Two pointers avoid that allocation and can reject a mismatch early.",
      code: `class Solution {
public:
    bool isPalindrome(string s) {
        string clean;
        for (unsigned char c : s) {
            if (isalnum(c)) clean += static_cast<char>(tolower(c));
        }
        return equal(clean.begin(), clean.end(), clean.rbegin());
    }
};`,
    },
  },
  "two-sum-ii-input-array-is-sorted": {
    name: "Opposing pointers",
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
    alternative: {
      name: "Binary search per complement",
      time: "O(n log n)",
      space: "O(1)",
      tradeoff: "Searching each suffix is a direct way to exploit sorted order. Two pointers avoid restarting the search for each first value.",
      code: `class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        for (int i = 0; i < numbers.size(); ++i) {
            long long needed = static_cast<long long>(target) - numbers[i];
            auto match = lower_bound(numbers.begin() + i + 1, numbers.end(), needed);
            if (match != numbers.end() && *match == needed) {
                int j = match - numbers.begin();
                return {i + 1, j + 1};
            }
        }
        return {};
    }
};`,
    },
  },
  "3sum": {
    name: "Sort and sweep with two pointers",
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
    alternative: {
      name: "Binary search for the third value",
      time: "O(n² log n)",
      space: "O(log n)",
      tradeoff: "Fixing two values makes duplicate handling simple. The two-pointer sweep removes a logarithmic factor by advancing both endpoints monotonically.",
      code: `class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        vector<vector<int>> result;
        int n = nums.size();
        for (int i = 0; i + 2 < n; ++i) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;
            for (int j = i + 1; j + 1 < n; ++j) {
                if (j > i + 1 && nums[j] == nums[j - 1]) continue;
                long long third = 0LL - nums[i] - nums[j];
                auto it = lower_bound(nums.begin() + j + 1, nums.end(), third);
                if (it != nums.end() && *it == third) {
                    result.push_back({nums[i], nums[j], *it});
                }
            }
        }
        return result;
    }
};`,
    },
  },
  "container-with-most-water": {
    name: "Two pointers on the shorter wall",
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
    alternative: {
      name: "All wall pairs",
      time: "O(n²)",
      space: "O(1)",
      tradeoff: "Checking all pairs is a useful small-input baseline but too slow at scale. Moving the shorter wall rules out many pairs at once.",
      code: `class Solution {
public:
    int maxArea(vector<int>& height) {
        int best = 0;
        for (int left = 0; left < height.size(); ++left) {
            for (int right = left + 1; right < height.size(); ++right) {
                int level = min(height[left], height[right]);
                best = max(best, level * (right - left));
            }
        }
        return best;
    }
};`,
    },
  },
  "trapping-rain-water": {
    name: "Two pointers with running maxima",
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
    alternative: {
      name: "Prefix and suffix maxima",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Precomputed walls make the water level at every index explicit. Two pointers compute those levels without storing either array.",
      code: `class Solution {
public:
    int trap(vector<int>& height) {
        int n = height.size();
        if (n == 0) return 0;
        vector<int> left(n), right(n);
        left[0] = height[0];
        right[n - 1] = height[n - 1];
        for (int i = 1; i < n; ++i) {
            left[i] = max(left[i - 1], height[i]);
        }
        for (int i = n - 2; i >= 0; --i) {
            right[i] = max(right[i + 1], height[i]);
        }
        int water = 0;
        for (int i = 0; i < n; ++i) {
            water += min(left[i], right[i]) - height[i];
        }
        return water;
    }
};`,
    },
  },
  "best-time-to-buy-and-sell-stock": {
    name: "Running minimum price",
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
    alternative: {
      name: "Kadane's algorithm on price changes",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Tracking the minimum directly models buying and selling. Summing consecutive changes is equally fast and useful if the input already contains daily differences.",
      code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int endingHere = 0, best = 0;
        for (int i = 1; i < prices.size(); ++i) {
            int change = prices[i] - prices[i - 1];
            endingHere = max(0, endingHere + change);
            best = max(best, endingHere);
        }
        return best;
    }
};`,
    },
  },
  "longest-substring-without-repeating-characters": {
    name: "Last-seen sliding window",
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
    alternative: {
      name: "Frequency-based sliding window",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Last-seen positions skip directly past a duplicate. A count table shrinks one byte at a time but extends naturally to allowing several copies.",
      code: `class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        int counts[256] = {};
        int left = 0, best = 0;
        for (int right = 0; right < s.size(); ++right) {
            unsigned char added = s[right];
            ++counts[added];
            while (counts[added] > 1) {
                unsigned char removed = s[left++];
                --counts[removed];
            }
            best = max(best, right - left + 1);
        }
        return best;
    }
};`,
    },
  },
  "longest-repeating-character-replacement": {
    name: "Sliding window with exact counts",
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
    alternative: {
      name: "Historical maximum frequency",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Exact counts keep every window valid and simplify the proof. A historical maximum avoids rescanning 26 counts: a stale peak can preserve a length but cannot set a new record.",
      code: `class Solution {
public:
    int characterReplacement(string s, int k) {
        int counts[26] = {};
        int left = 0, peak = 0, best = 0;
        for (int right = 0; right < s.size(); ++right) {
            peak = max(peak, ++counts[s[right] - 'A']);
            if (right - left + 1 > peak + k) {
                --counts[s[left] - 'A'];
                ++left;
            }
            best = max(best, right - left + 1);
        }
        return best;
    }
};`,
    },
  },
  "permutation-in-string": {
    name: "Fixed window with letter counts",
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
    alternative: {
      name: "Running character deficit",
      time: "O(m + n)",
      space: "O(1)",
      tradeoff: "Comparing 26 counts is easy to verify. Tracking the total missing letters avoids a full comparison per window but requires careful updates around zero.",
      code: `class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        if (s1.empty()) return true;
        int need[26] = {};
        for (char c : s1) ++need[c - 'a'];
        int width = s1.size(), missing = width;
        for (int i = 0; i < s2.size(); ++i) {
            if (need[s2[i] - 'a']-- > 0) --missing;
            if (i >= width && ++need[s2[i - width] - 'a'] > 0) ++missing;
            if (missing == 0) return true;
        }
        return false;
    }
};`,
    },
  },
  "minimum-window-substring": {
    name: "Shrinking window with deficits",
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
    alternative: {
      name: "Expand from every start",
      time: "O(n² + m)",
      space: "O(1)",
      tradeoff: "Restarting at each of n source positions is a slow baseline after counting m target bytes. The sliding window reuses those counts as both endpoints advance.",
      code: `class Solution {
public:
    string minWindow(string s, string t) {
        if (t.empty()) return "";
        array<int, 256> target{};
        for (unsigned char c : t) ++target[c];
        int bestStart = 0, bestLength = INT_MAX;
        for (int left = 0; left < s.size(); ++left) {
            auto need = target;
            int missing = t.size();
            for (int right = left; right < s.size(); ++right) {
                unsigned char c = s[right];
                if (need[c]-- > 0) --missing;
                if (missing == 0) {
                    if (right - left + 1 < bestLength) {
                        bestStart = left;
                        bestLength = right - left + 1;
                    }
                    break;
                }
            }
        }
        return bestLength == INT_MAX ? "" : s.substr(bestStart, bestLength);
    }
};`,
    },
  },
  "sliding-window-maximum": {
    name: "Monotonic deque",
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
    alternative: {
      name: "Ordered multiset",
      time: "O(n log(k + 1))",
      space: "O(k)",
      tradeoff: "A deque discards dominated candidates in linear total time. A multiset costs more per update but keeps every value available in sorted order.",
      code: `class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        multiset<int> window;
        vector<int> result;
        for (int i = 0; i < nums.size(); ++i) {
            if (i >= k) window.erase(window.find(nums[i - k]));
            window.insert(nums[i]);
            if (i >= k - 1) result.push_back(*window.rbegin());
        }
        return result;
    }
};`,
    },
  },
  "valid-parentheses": {
    name: "Stack of expected closers",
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
    alternative: {
      name: "In-place stack",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "An explicit stack keeps the input intact. If the string buffer is writable, its processed prefix can hold pending closers without a separate stack.",
      code: `class Solution {
public:
    bool isValid(string s) {
        int depth = 0;
        for (char bracket : s) {
            if (bracket == '(') s[depth++] = ')';
            else if (bracket == '[') s[depth++] = ']';
            else if (bracket == '{') s[depth++] = '}';
            else if (depth == 0 || s[--depth] != bracket) return false;
        }
        return depth == 0;
    }
};`,
    },
  },
  "min-stack": {
    name: "Minimum at each stack depth",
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
    alternative: {
      name: "Separate minima stack",
      time: "O(1)",
      space: "O(n)",
      tradeoff: "Storing pairs keeps push and pop logic simple. A separate stack saves entries when new minima are rare, but equal minima must be recorded too.",
      code: `class MinStack {
    stack<int> values;
    stack<int> minima;

public:
    void push(int val) {
        values.push(val);
        if (minima.empty() || val <= minima.top()) minima.push(val);
    }

    void pop() {
        if (values.top() == minima.top()) minima.pop();
        values.pop();
    }

    int top() {
        return values.top();
    }

    int getMin() {
        return minima.top();
    }
};`,
    },
  },
  "evaluate-reverse-polish-notation": {
    name: "Operand stack",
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
    alternative: {
      name: "Recursive reverse parse",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Parsing backward makes the expression tree explicit in the call order. Use the iterative stack for deeply nested expressions to avoid call-stack overflow.",
      code: `class Solution {
    int parse(const vector<string>& tokens, int& index) {
        const string& token = tokens[index--];
        if (token != "+" && token != "-" && token != "*" && token != "/") {
            return stoi(token);
        }
        int right = parse(tokens, index);
        int left = parse(tokens, index);
        if (token == "+") return left + right;
        if (token == "-") return left - right;
        if (token == "*") return left * right;
        return left / right;
    }

public:
    int evalRPN(vector<string>& tokens) {
        int index = static_cast<int>(tokens.size()) - 1;
        return parse(tokens, index);
    }
};`,
    },
  },
  "generate-parentheses": {
    name: "Backtracking with balance constraints",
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
    alternative: {
      name: "Generate and validate all strings",
      time: "O(n · 4ⁿ)",
      space: "O(n)",
      tradeoff: "This slow baseline tests every length-2n string. Backtracking rejects invalid prefixes immediately and avoids exploring all their completions.",
      code: `class Solution {
    bool balanced(const string& path) {
        int depth = 0;
        for (char c : path) {
            depth += c == '(' ? 1 : -1;
            if (depth < 0) return false;
        }
        return depth == 0;
    }

    void build(string& path, int index, vector<string>& result) {
        if (index == path.size()) {
            if (balanced(path)) result.push_back(path);
            return;
        }
        for (char c : {'(', ')'}) {
            path[index] = c;
            build(path, index + 1, result);
        }
    }

public:
    vector<string> generateParenthesis(int n) {
        vector<string> result;
        string path(2 * n, '(');
        build(path, 0, result);
        return result;
    }
};`,
    },
  },
  "daily-temperatures": {
    name: "Monotonic stack of days",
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
    alternative: {
      name: "Backward jumps through answers",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "The stack makes the linear-time argument straightforward. Scanning backward saves memory by using computed waits as links to skip cooler days.",
      code: `class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        int n = temperatures.size();
        vector<int> wait(n, 0);
        for (int day = n - 2; day >= 0; --day) {
            int next = day + 1;
            while (next < n && temperatures[next] <= temperatures[day]) {
                if (wait[next] == 0) {
                    next = n;
                    break;
                }
                next += wait[next];
            }
            if (next < n) wait[day] = next - day;
        }
        return wait;
    }
};`,
    },
  },
  "car-fleet": {
    name: "Sort and track fleet arrival",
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
    alternative: {
      name: "Direct position buckets",
      time: "O(n + target)",
      space: "O(target)",
      tradeoff: "Sorting scales with the number of cars, even on sparse roads. If the target distance is small, index arrivals by position to skip sorting.",
      code: `class Solution {
public:
    int carFleet(int target, vector<int>& position, vector<int>& speed) {
        vector<double> arrival(target, 0);
        for (int i = 0; i < position.size(); ++i) {
            double distance = target - position[i];
            arrival[position[i]] = distance / speed[i];
        }

        int fleets = 0;
        double fleetTime = 0;
        for (int pos = target - 1; pos >= 0; --pos) {
            if (arrival[pos] > fleetTime) {
                ++fleets;
                fleetTime = arrival[pos];
            }
        }
        return fleets;
    }
};`,
    },
  },
  "largest-rectangle-in-histogram": {
    name: "Increasing stack with left boundaries",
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
    alternative: {
      name: "Running minimum for each interval",
      time: "O(n²)",
      space: "O(1)",
      tradeoff: "Checking every interval is a simple but slow baseline. The stack finds each height's widest span without revisiting all possible endpoints.",
      code: `class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        int best = 0;
        for (int left = 0; left < heights.size(); ++left) {
            int shortest = heights[left];
            for (int right = left; right < heights.size(); ++right) {
                shortest = min(shortest, heights[right]);
                best = max(best, shortest * (right - left + 1));
            }
        }
        return best;
    }
};`,
    },
  },
  "binary-search": {
    name: "Iterative binary search",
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
    alternative: {
      name: "Lower-bound search",
      time: "O(log n)",
      space: "O(1)",
      tradeoff: "Direct search can return on any match. Use a half-open lower bound when the first occurrence or insertion position also matters.",
      code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0, high = nums.size();
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] < target) low = mid + 1;
            else high = mid;
        }
        if (low < nums.size() && nums[low] == target) return low;
        return -1;
    }
};`,
    },
  },
  "search-a-2d-matrix": {
    name: "Flattened binary search",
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
    alternative: {
      name: "Row then column search",
      time: "O(log m + log n)",
      space: "O(1)",
      tradeoff: "Flattening gives one search loop. Searching row ends first avoids index conversion and makes the row-ordering assumption explicit.",
      code: `class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        if (matrix.empty() || matrix[0].empty()) return false;
        int low = 0, high = matrix.size();
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (matrix[mid].back() < target) low = mid + 1;
            else high = mid;
        }
        if (low == matrix.size()) return false;
        const auto& row = matrix[low];
        return binary_search(row.begin(), row.end(), target);
    }
};`,
    },
  },
  "koko-eating-bananas": {
    name: "Binary search on speed",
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
    alternative: {
      name: "Linear speed scan",
      time: "O(n · M)",
      space: "O(1)",
      tradeoff: "Testing speeds in order illustrates feasibility but is too slow for large piles. Binary search skips entire ranges because required hours never increase with speed.",
      code: `class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int largest = *max_element(piles.begin(), piles.end());
        for (int speed = 1; speed < largest; ++speed) {
            long long hours = 0;
            for (int pile : piles) {
                hours += 1 + (pile - 1) / speed;
                if (hours > h) break;
            }
            if (hours <= h) return speed;
        }
        return largest;
    }
};`,
    },
  },
  "find-minimum-in-rotated-sorted-array": {
    name: "Binary search against the right edge",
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
    alternative: {
      name: "Scan for the rotation point",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "The first drop identifies the minimum but may take a full scan. Use the binary search to satisfy the logarithmic-time requirement.",
      code: `class Solution {
public:
    int findMin(vector<int>& nums) {
        for (int i = 1; i < nums.size(); ++i) {
            if (nums[i] < nums[i - 1]) return nums[i];
        }
        return nums.front();
    }
};`,
    },
  },
  "search-in-rotated-sorted-array": {
    name: "Binary search by sorted half",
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
    alternative: {
      name: "Find the pivot, then search",
      time: "O(log n)",
      space: "O(1)",
      tradeoff: "One search needs no separate pivot pass. Finding the pivot first lets you reuse it for many targets on the same array.",
      code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int n = nums.size();
        if (n == 0) return -1;
        int low = 0, high = n - 1;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] > nums[high]) low = mid + 1;
            else high = mid;
        }

        int pivot = low;
        low = 0;
        high = n - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            int index = (pivot + mid) % n;
            if (nums[index] == target) return index;
            if (nums[index] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
};`,
    },
  },
  "time-based-key-value-store": {
    name: "Append-only histories and binary search",
    approach: "Append increasing timestamps, then search for the first timestamp after the query and return the preceding value. Here n counts all records and k the records for one key.",
    time: "O(1) amortized set, O(log(k + 1)) get on average",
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
    alternative: {
      name: "Ordered timestamp maps",
      time: "O(log(k + 1)) average per operation",
      space: "O(n)",
      tradeoff: "Vectors give cheaper appends for increasing timestamps. An ordered map also handles out-of-order writes and timestamp replacements.",
      code: `class TimeMap {
    unordered_map<string, map<int, string>> history;

public:
    void set(string key, string value, int timestamp) {
        history[key][timestamp] = std::move(value);
    }

    string get(string key, int timestamp) {
        auto found = history.find(key);
        if (found == history.end()) return "";
        const auto& entries = found->second;
        auto after = entries.upper_bound(timestamp);
        if (after == entries.begin()) return "";
        return prev(after)->second;
    }
};`,
    },
  },
  "median-of-two-sorted-arrays": {
    name: "Binary partition of the shorter array",
    approach: "Binary search the shorter array's cut, placing half the combined elements on the left and giving it the extra one for odd totals. When neither left maximum exceeds the opposite right minimum, the boundary values determine the median.",
    time: "O(log(min(m, n) + 1))",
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
    alternative: {
      name: "Merge up to the middle",
      time: "O(m + n)",
      space: "O(1)",
      tradeoff: "A partial merge tracks only the last two values but still takes linear time. Use binary partition to meet the logarithmic-time requirement.",
      code: `class Solution {
public:
    double findMedianSortedArrays(vector<int>& a, vector<int>& b) {
        int m = a.size(), n = b.size();
        int i = 0, j = 0;
        double previous = 0, current = 0;
        for (int step = 0; step <= (m + n) / 2; ++step) {
            previous = current;
            if (j == n || (i < m && a[i] <= b[j])) {
                current = a[i++];
            } else {
                current = b[j++];
            }
        }
        if ((m + n) % 2 == 1) return current;
        return (previous + current) / 2.0;
    }
};`,
    },
  },
};

export default arrays;
