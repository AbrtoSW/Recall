const arrays = {
  "contains-duplicate": {
    name: "One-pass hash set",
    pattern: "Hash Set",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0217-contains-duplicate.cpp",
      name: "One-pass hash set",
      time: "O(n) average",
      space: "O(n)",
      comparison: "Both use one hash set. NeetCode checks find before insert; the primary reads the insertion result to avoid a second lookup.",
      code: `class Solution {
public:
    bool containsDuplicate(vector<int>& nums) {
        unordered_set<int> s;

        for (int i = 0; i < nums.size(); i++) {
            if (s.find(nums[i]) != s.end()) {
                return true;
            }
            s.insert(nums[i]);
        }

        return false;
    }
};`,
    },
  },
  "valid-anagram": {
    name: "Letter counts",
    pattern: "Hash Map",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0242-valid-anagram.cpp",
      name: "Parallel frequency maps",
      time: "O(n) average",
      space: "O(1)",
      comparison: "NeetCode compares two hash maps, which also work for arbitrary bytes. The primary uses one fixed table for the specified lowercase alphabet.",
      code: `class Solution {
public:
    bool isAnagram(string s, string t) {
        if (s.size() != t.size()) return false;

        unordered_map<char, int> smap;
        unordered_map<char, int> tmap;

        for (int i = 0; i < s.size(); i++) {
            smap[s[i]]++;
            tmap[t[i]]++;
        }

        for (auto const& [key, value] : smap) {
            if (value != tmap[key]) {
                return false;
            }
        }
        return true;
    }
};`,
    },
  },
  "two-sum": {
    name: "One-pass hash map",
    pattern: "Hash Map",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Look up the complement before storing the current index. This lets equal values form a pair without ever using the same index twice.",
    time: "O(n) average",
    space: "O(n)",
    code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<long long, int> index;
        for (int i = 0; i < ssize(nums); ++i) {
            long long complement = static_cast<long long>(target) - nums[i];
            auto match = index.find(complement);
            if (match != index.end()) return {match->second, i};
            index[nums[i]] = i;
        }
        return {};
    }
};`,
    neetcode: {
      file: "0001-two-sum.cpp",
      name: "One-pass hash map",
      time: "O(n) average",
      space: "O(n)",
      comparison: "Both look up the complement before inserting. NeetCode preserves the earliest index with insert; the primary stores the latest index and reuses the lookup iterator.",
      code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        int n = nums.size();
        unordered_map<long long, int> mp;

        for (int i = 0; i < n; i++) {
            long long complement = static_cast<long long>(target) - nums[i];
            if (mp.find(complement) != mp.end()) {
                return {mp[complement], i};
            }
            mp.insert({nums[i], i});
        }
        return {};
    }
};`,
    },
  },
  "group-anagrams": {
    name: "Sorted word keys",
    pattern: "Hash Map",
    sources: ["neetcode-best", "interview-consensus"],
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
            ranges::sort(key);
            auto [it, inserted] = groupIndex.emplace(key, result.size());
            if (inserted) result.emplace_back();
            result[it->second].push_back(word);
        }
        return result;
    }
};`,
    neetcode: {
      file: "0049-group-anagrams.cpp",
      name: "Letter-frequency keys",
      time: "O(n · k) average",
      space: "O(n · k)",
      comparison: "NeetCode avoids sorting by counting lowercase letters, then copies the groups into the result. The primary sorts each key but builds the output groups directly.",
      code: `class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, vector<string>> m;
        for (int i = 0; i < strs.size(); i++) {
            string key = getKey(strs[i]);
            m[key].push_back(strs[i]);
        }

        vector<vector<string>> result;
        for (auto it = m.begin(); it != m.end(); it++) {
            result.push_back(it->second);
        }
        return result;
    }
private:
    string getKey(string str) {
        vector<int> count(26);
        for (int j = 0; j < str.size(); j++) {
            count[str[j] - 'a']++;
        }

        string key = "";
        for (int i = 0; i < count.size(); i++) {
            key.append(to_string(count[i]) + '#');
        }
        return key;
    }
};`,
    },
  },
  "top-k-frequent-elements": {
    name: "Frequency buckets",
    pattern: "Bucket Sort",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Bucket each distinct number by frequency, which cannot exceed n. Read buckets from highest to lowest until k numbers have been collected.",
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
        for (int count = ssize(nums); count > 0; --count) {
            for (int value : buckets[count]) {
                result.push_back(value);
                if (ssize(result) == k) return result;
            }
        }
        return result;
    }
};`,
    neetcode: {
      file: "0347-top-k-frequent-elements.cpp",
      name: "Frequency buckets",
      time: "O(n) average",
      space: "O(n)",
      comparison: "Both bucket by frequency. NeetCode appends a range from each bucket, while the primary adds values individually and returns as soon as it has k.",
      code: `class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {
        int n = nums.size();

        unordered_map<int, int> m;
        for (int i = 0; i < n; i++) {
            m[nums[i]]++;
        }

        vector<vector<int>> buckets(n + 1);
        for (auto it = m.begin(); it != m.end(); it++) {
            buckets[it->second].push_back(it->first);
        }

        vector<int> result;

        for (int i = n; i >= 0; i--) {
            if (ssize(result) >= k) {
                break;
            }
            if (!buckets[i].empty()) {
                int take = min<int>(k - result.size(), buckets[i].size());
                auto first = buckets[i].begin();
                result.insert(result.end(), first, first + take);
            }
        }

        return result;
    }
};`,
    },
  },
  "product-of-array-except-self": {
    name: "Running prefix and suffix",
    pattern: "Prefix Product",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Store the product strictly to the left of each index in the output. Multiply by a running right product on the return pass, avoiding division even when zeros occur.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        int n = ssize(nums);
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
    neetcode: {
      file: "0238-product-of-array-except-self.cpp",
      name: "Running prefix and suffix",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both reuse the output for left products. NeetCode carries a separate prefix variable; the primary reads the previous output entry instead.",
      code: `class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        int n = nums.size();
        vector<int> result(n, 1);

        int prefix = 1;
        for (int i = 0; i < n; i++) {
            result[i] = prefix;
            prefix = prefix * nums[i];
        }

        int postfix = 1;
        for (int i = n - 1; i >= 0; i--) {
            result[i] = result[i] * postfix;
            postfix = postfix * nums[i];
        }

        return result;
    }
};`,
    },
  },
  "valid-sudoku": {
    name: "Row, column and box tables",
    pattern: "Hash Map",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0036-valid-sudoku.cpp",
      name: "Row, column and box tables",
      time: "O(1)",
      space: "O(1)",
      comparison: "Both track the same three constraints. NeetCode marks each table separately, while the primary uses one chained assignment for the same digit.",
      code: `class Solution {
public:
    bool isValidSudoku(vector<vector<char>>& board) {
        const int cnt = 9;
        bool row[cnt][cnt] = {false};
        bool col[cnt][cnt] = {false};
        bool sub[cnt][cnt] = {false};

        for (int r = 0; r < cnt; ++r) {
            for (int c = 0; c < cnt; ++c) {
                if (board[r][c] == '.')
                    continue;

                int idx = board[r][c] - '0' - 1;
                int area = (r / 3) * 3 + (c / 3);

                if (row[r][idx] || col[c][idx] || sub[area][idx]) {
                    return false;
                }

                row[r][idx] = true;
                col[c][idx] = true;
                sub[area][idx] = true;
            }
        }
        return true;
    }
};`,
    },
  },
  "encode-and-decode-strings": {
    name: "Decimal length prefixes",
    pattern: "String",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0271-encode-and-decode-strings.cpp",
      name: "Decimal length prefixes",
      time: "O(n)",
      space: "O(L)",
      comparison: "Both use length prefixes. NeetCode parses a substring and copies a temporary word of up to L bytes; the primary parses digits in place and constructs each word in the output.",
      code: `class Codec {
public:
    string encode(vector<string>& strs) {
        string result;

        for (const string& str : strs) {
            result.append(to_string(str.size()));
            result.push_back('#');
            result.append(str);
        }

        return result;
    }

    vector<string> decode(string s) {
        vector<string> result;

        size_t i = 0;
        while (i < s.size()) {
            size_t j = i;
            while (s[j] != '#') {
                j++;
            }
            size_t length = stoull(s.substr(i, j - i));
            string str = s.substr(j + 1, length);
            result.push_back(str);
            i = j + 1 + length;
        }

        return result;
    }
};`,
    },
  },
  "longest-consecutive-sequence": {
    name: "Hash set and run starts",
    pattern: "Hash Set",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Start a run only at a value whose predecessor is absent. Iterating over distinct values ensures each run is traversed once, even with duplicates.",
    time: "O(n) average",
    space: "O(n)",
    code: `class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        unordered_set<long long> values(nums.begin(), nums.end());
        int longest = 0;
        for (long long start : values) {
            if (values.contains(start - 1)) continue;
            int length = 1;
            while (values.contains(start + length)) ++length;
            longest = max(longest, length);
        }
        return longest;
    }
};`,
    neetcode: {
      file: "0128-longest-consecutive-sequence.cpp",
      name: "Hash set and run starts",
      time: "O(n) average",
      space: "O(n)",
      comparison: "Both scan only from values with no predecessor. NeetCode nests the scan under a count check; the primary skips non-starts with contains.",
      code: `class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        unordered_set<long long> s(nums.begin(), nums.end());
        int longest = 0;
        for (auto n : s) {
            if (!s.count(n - 1)) {
                int length = 1;
                while (s.count(n + length))
                    ++length;
                longest = max(longest, length);
            }
        }
        return longest;
    }
};`,
    },
  },
  "valid-palindrome": {
    name: "Inward two pointers",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Move inward from both ends, skipping non-alphanumeric bytes. Compare the remaining pairs in lowercase without constructing a cleaned string.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool isPalindrome(string s) {
        int left = 0, right = ssize(s) - 1;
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
    neetcode: {
      file: "0125-valid-palindrome.cpp",
      name: "Inward two pointers",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both compare letters and digits in place. NeetCode skips whole runs of punctuation in inner loops; the primary advances one skipped byte per iteration.",
      code: `class Solution {
public:
    bool isPalindrome(string s) {
        int i = 0;
        int j = static_cast<int>(s.size()) - 1;

        while (i < j) {
            while (i < j && !isalnum(static_cast<unsigned char>(s[i]))) {
                i++;
            }
            while (i < j && !isalnum(static_cast<unsigned char>(s[j]))) {
                j--;
            }
            unsigned char first = s[i], last = s[j];
            if (tolower(first) != tolower(last)) {
                return false;
            }
            i++;
            j--;
        }

        return true;
    }
};`,
    },
  },
  "two-sum-ii-input-array-is-sorted": {
    name: "Opposing pointers",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "If the sum of the endpoints is too small, the left value cannot work with any remaining partner. Apply the symmetric rule for a large sum and return one-based indices.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int left = 0, right = ssize(numbers) - 1;
        while (left < right) {
            long long sum = static_cast<long long>(numbers[left]) + numbers[right];
            if (sum == target) return {left + 1, right + 1};
            if (sum < target) ++left;
            else --right;
        }
        return {};
    }
};`,
    neetcode: {
      file: "0167-two-sum-ii-input-array-is-sorted.cpp",
      name: "Opposing pointers",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both narrow the same sorted interval. NeetCode appends the two one-based indices before breaking; the primary returns the pair directly.",
      code: `class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int i = 0;
        int j = static_cast<int>(numbers.size()) - 1;

        vector<int> result;

        while (i < j) {
            long long sum = 0LL + numbers[i] + numbers[j];
            if (sum < target) {
                i++;
            } else if (sum > target) {
                j--;
            } else {
                result.push_back(i + 1);
                result.push_back(j + 1);
                break;
            }
        }

        return result;
    }
};`,
    },
  },
  "3sum": {
    name: "Sort and sweep with two pointers",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Sort the array and fix each distinct first value, then scan the remaining range with two pointers. Skip repeated endpoint values after a match so each triplet appears once.",
    time: "O(n²)",
    space: "O(log n)",
    code: `class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        ranges::sort(nums);
        vector<vector<int>> result;
        int n = ssize(nums);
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
    neetcode: {
      file: "0015-3sum.cpp",
      name: "Sort and sweep with two pointers",
      time: "O(n²)",
      space: "O(log n)",
      comparison: "Both sort and sweep. NeetCode compares adjacent values to skip duplicates; the primary saves the matched values and skips every copy of each.",
      code: `class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        vector<vector<int>> result;

        int n = nums.size();
        if (n < 3) {
            return result;
        }

        sort(nums.begin(), nums.end());

        for (int i = 0; i < n - 2; i++) {
            if (nums[i] > 0) {
                break;
            }
            if (i > 0 && nums[i - 1] == nums[i]) {
                continue;
            }

            int j = i + 1;
            int k = n - 1;

            while (j < k) {
                long long sum = 0LL + nums[i] + nums[j] + nums[k];

                if (sum < 0) {
                    j++;
                } else if (sum > 0) {
                    k--;
                } else {
                    result.push_back({nums[i], nums[j], nums[k]});

                    while (j < k && nums[j] == nums[j + 1]) {
                        j++;
                    }
                    j++;

                    while (j < k && nums[k - 1] == nums[k]) {
                        k--;
                    }
                    k--;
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
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Start with the widest container and move the shorter wall. Keeping that wall while reducing the width cannot improve the area.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxArea(vector<int>& height) {
        int left = 0, right = ssize(height) - 1;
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
    neetcode: {
      file: "0011-container-with-most-water.cpp",
      name: "Two pointers on the shorter wall",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both move the shorter wall, choosing the left on ties. NeetCode stores the current area, while the primary names the limiting height instead.",
      code: `class Solution {
public:
    int maxArea(vector<int>& height) {
        int i = 0;
        int j = static_cast<int>(height.size()) - 1;

        int curr = 0;
        int result = 0;

        while (i < j) {
            curr = (j - i) * min(height[i], height[j]);
            result = max(result, curr);

            if (height[i] <= height[j]) {
                i++;
            } else {
                j--;
            }
        }

        return result;
    }
};`,
    },
  },
  "trapping-rain-water": {
    name: "Two pointers with running maxima",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Track the highest wall seen from each end. The smaller maximum fixes the water level on its side because the opposite wall is already high enough.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int trap(vector<int>& height) {
        int left = 0, right = ssize(height) - 1;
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
    neetcode: {
      file: "0042-trapping-rain-water.cpp",
      name: "Two pointers with running maxima",
      time: "O(n)",
      space: "O(1)",
      comparison: "NeetCode seeds both maxima from the endpoints and moves before counting water. The primary starts at zero and counts before moving, so it needs no empty-input guard.",
      code: `class Solution {
public:
    int trap(vector<int>& height) {
        if (height.empty()) return 0;
        int i = 0;
        int j = static_cast<int>(height.size()) - 1;

        int maxLeft = height[i];
        int maxRight = height[j];

        int result = 0;

        while (i < j) {
            if (maxLeft <= maxRight) {
                i++;
                maxLeft = max(maxLeft, height[i]);
                result += maxLeft - height[i];
            } else {
                j--;
                maxRight = max(maxRight, height[j]);
                result += maxRight - height[j];
            }
        }

        return result;
    }
};`,
    },
  },
  "best-time-to-buy-and-sell-stock": {
    name: "One-pass min-buy DP",
    pattern: "Dynamic Programming",
    sources: ["neetcode-best", "interview-consensus"],

    approach: "Dynamic Programming: keep the cheapest buy so far and the best profit. On each day, sell against that min buy, then update the min. Same O(n)/O(1) idea as a sliding window, without needing two indices.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        if (prices.empty()) return 0;
        int best = 0;
        int min_buy = prices.front();
        for (int sell : prices) {
            best = max(best, sell - min_buy);
            min_buy = min(min_buy, sell);
        }
        return best;
    }
};`,
    neetcode: {
      file: "0121-best-time-to-buy-and-sell-stock.cpp",
      name: "Dynamic Programming",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both use NeetCode Best’s Dynamic Programming pattern: one pass, running min buy, running max profit. NeetCode’s middle Two Pointers framing is the same asymptotics with buy/sell indices; the interview pick matches Best and stays idiomatic C++23.",
      code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int maxP = 0;
        int minBuy = prices[0];

        for (int& sell : prices) {
            maxP = max(maxP, sell - minBuy);
            minBuy = min(minBuy, sell);
        }
        return maxP;
    }
};`,
    },
  },
  "longest-substring-without-repeating-characters": {
    name: "Last-seen sliding window",
    pattern: "Sliding Window",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "For each byte, remember the index just after its last occurrence. Jump the left boundary to that index on a repeat, but never move it backward.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        int nextStart[256] = {};
        int left = 0, best = 0;
        for (int right = 0; right < ssize(s); ++right) {
            unsigned char current = s[right];
            left = max(left, nextStart[current]);
            nextStart[current] = right + 1;
            best = max(best, right - left + 1);
        }
        return best;
    }
};`,
    neetcode: {
      file: "0003-longest-substring-without-repeating-characters.cpp",
      name: "Sliding window with a hash set",
      time: "O(n) average",
      space: "O(1)",
      comparison: "NeetCode erases bytes from a set until the window is unique. The primary jumps past the duplicate in one step using its last position; both use bounded space for byte strings.",
      code: `class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        unordered_set<char> chars;
        int maxSize = 0;
        int i = 0, j = 0;
        while (j < s.size()) {
            while (chars.find(s[j]) != chars.end()) {
                chars.erase(s[i]);
                ++i;
            }
            maxSize = max(maxSize, j - i + 1);
            chars.insert(s[j]);
            ++j;
        }
        return maxSize;
    }
};`,
    },
  },
  "longest-repeating-character-replacement": {
    name: "Sliding window with exact counts",
    pattern: "Sliding Window",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "The cheapest way to make a window uniform is to keep its most frequent letter. Shrink until at most k other letters remain, checking only 26 counts each time.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int characterReplacement(string s, int k) {
        array<int, 26> counts{};
        int left = 0, best = 0;
        for (int right = 0; right < ssize(s); ++right) {
            ++counts[s[right] - 'A'];
            while (right - left + 1 > k + ranges::max(counts)) {
                --counts[s[left] - 'A'];
                ++left;
            }
            best = max(best, right - left + 1);
        }
        return best;
    }
};`,
    neetcode: {
      file: "0424-longest-repeating-character-replacement.cpp",
      name: "Historical maximum frequency",
      time: "O(n)",
      space: "O(1)",
      comparison: "NeetCode avoids rescanning the alphabet by keeping a historical peak, so its current window can be invalid. The primary recomputes the maximum to keep every window valid.",
      code: `class Solution {
public:
    int characterReplacement(string s, int k) {
        vector<int> count(26);
        int maxCount = 0;

        int i = 0;
        int j = 0;

        int result = 0;

        while (j < s.size()) {
            count[s[j] - 'A']++;
            maxCount = max(maxCount, count[s[j] - 'A']);
            if (j - i + 1 - maxCount > k) {
                count[s[i] - 'A']--;
                i++;
            }
            result = max(result, j - i + 1);
            j++;
        }

        return result;
    }
};`,
    },
  },
  "permutation-in-string": {
    name: "Fixed window with letter counts",
    pattern: "Sliding Window",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0567-permutation-in-string.cpp",
      name: "Fixed window with one difference table",
      time: "O(m + n)",
      space: "O(1)",
      comparison: "Both slide a fixed-width window. NeetCode checks one difference table for zeros; the primary compares two arrays directly, avoiding a separate helper.",
      code: `class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        int m = s1.size();
        int n = s2.size();
        if (m > n) {
            return false;
        }

        vector<int> count(26);
        for (int i = 0; i < m; i++) {
            count[s1[i] - 'a']++;
            count[s2[i] - 'a']--;
        }
        if (isPermutation(count)) {
            return true;
        }

        for (int i = m; i < n; i++) {
            count[s2[i] - 'a']--;
            count[s2[i - m] - 'a']++;
            if (isPermutation(count)) {
                return true;
            }
        }

        return false;
    }
private:
    bool isPermutation(vector<int>& count) {
        for (int i = 0; i < 26; i++) {
            if (count[i] != 0) {
                return false;
            }
        }
        return true;
    }
};`,
    },
  },
  "minimum-window-substring": {
    name: "Shrinking window with deficits",
    pattern: "Sliding Window",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Track how many character copies are still missing from the window, letting negative counts represent surplus copies. Once all copies are present, shrink from the left until one is lost.",
    time: "O(m + n)",
    space: "O(1)",
    code: `class Solution {
public:
    string minWindow(string s, string t) {
        if (t.empty() || t.size() > s.size()) return "";
        int need[256] = {};
        for (unsigned char c : t) ++need[c];

        int missing = ssize(t), left = 0;
        int bestStart = 0, bestLength = INT_MAX;
        for (int right = 0; right < ssize(s); ++right) {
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
    neetcode: {
      file: "0076-minimum-window-substring.cpp",
      name: "Sliding window with a deficit map",
      time: "O(m + n) average",
      space: "O(1)",
      comparison: "Both count missing copies. NeetCode uses a hash map and an exclusive right edge, while the primary uses an inclusive edge and a fixed byte table to avoid hashing.",
      code: `class Solution {
public:
    string minWindow(string s, string t) {
        if (t.empty()) return "";
        unordered_map<char, int> m;
        for (int i = 0; i < t.size(); i++) {
            m[t[i]]++;
        }

        int i = 0;
        int j = 0;

        int counter = t.size();

        int minStart = 0;
        int minLength = INT_MAX;

        while (j < s.size()) {
            if (m[s[j]] > 0) {
                counter--;
            }

            m[s[j]]--;

            j++;

            while (counter == 0) {
                if (j - i < minLength) {
                    minStart = i;
                    minLength = j - i;
                }

                m[s[i]]++;

                if (m[s[i]] > 0) {
                    counter++;
                }
                i++;
            }
        }

        if (minLength != INT_MAX) {
            return s.substr(minStart, minLength);
        }
        return "";
    }
};`,
    },
  },
  "sliding-window-maximum": {
    name: "Monotonic deque",
    pattern: "Queue",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Keep indices in a deque ordered by decreasing value. Expire old indices at the front and discard smaller or equal values at the back because the new value outlasts them.",
    time: "O(n)",
    space: "O(k)",
    code: `class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        deque<int> candidates;
        vector<int> result;
        for (int i = 0; i < ssize(nums); ++i) {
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
    neetcode: {
      file: "0239-sliding-window-maximum.cpp",
      name: "Monotonic deque",
      time: "O(n)",
      space: "O(k)",
      comparison: "Both maintain a monotonic deque. NeetCode keeps equal values until they expire; the primary drops older ties because the new index lasts longer.",
      code: `class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        deque<int> dq;
        vector<int> result;

        int i = 0;
        int j = 0;

        while (j < nums.size()) {
            while (!dq.empty() && nums[dq.back()] < nums[j]) {
                dq.pop_back();
            }
            dq.push_back(j);

            if (i > dq.front()) {
                dq.pop_front();
            }

            if (j + 1 >= k) {
                result.push_back(nums[dq.front()]);
                i++;
            }
            j++;
        }

        return result;
    }
};`,
    },
  },
  "valid-parentheses": {
    name: "Stack of expected closers",
    pattern: "Stack",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0020-valid-parentheses.cpp",
      name: "Opener stack and bracket map",
      time: "O(n)",
      space: "O(n)",
      comparison: "NeetCode stacks openers and maps each closer to its match. The primary stacks expected closers directly, removing the need for map lookups.",
      code: `class Solution {
public:
    bool isValid(string s) {
        stack<char> open;
        unordered_map<char, char> parens = {
            {')', '('},
            {']', '['},
            {'}', '{'},
        };

        for (const auto& c : s) {
            if (parens.find(c) != parens.end()) {
                if (open.empty()) {
                    return false;
                }

                if (open.top() != parens[c]) {
                    return false;
                }

                open.pop();
            } else {
                open.push(c);
            }
        }

        return open.empty();
    }
};`,
    },
  },
  "min-stack": {
    name: "Minimum at each stack depth",
    pattern: "Stack",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0155-min-stack.cpp",
      name: "Stack of minima with counts",
      time: "O(1)",
      space: "O(n)",
      comparison: "NeetCode counts repeats of each active minimum in a second stack. The primary stores a minimum at every depth, simplifying pop at the cost of repeating values.",
      code: `class MinStack {
public:
    void push(int val) {
        stk.push(val);

        if (minStk.empty() || val < minStk.top().first) {
            minStk.push({val, 1});
        } else if (val == minStk.top().first) {
            minStk.top().second++;
        }
    }

    void pop() {
        if (stk.top() == minStk.top().first) {
            minStk.top().second--;
            if (minStk.top().second == 0) {
                minStk.pop();
            }
        }
        stk.pop();
    }

    int top() {
        return stk.top();
    }

    int getMin() {
        return minStk.top().first;
    }
private:
    stack<int> stk;
    stack<pair<int, int>> minStk;
};`,
    },
  },
  "evaluate-reverse-polish-notation": {
    name: "Operand stack",
    pattern: "Stack",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0150-evaluate-reverse-polish-notation.cpp",
      name: "Operand stack",
      time: "O(n)",
      space: "O(n)",
      comparison: "Both pop the right operand first. NeetCode recognizes numbers by length or a digit, while the primary checks for the four operators explicitly.",
      code: `class Solution {
public:
    int evalRPN(vector<string>& tokens) {
        stack<int> stk;

        for (int i = 0; i < tokens.size(); i++) {
            string token = tokens[i];

            if (token.size() > 1 || isdigit(static_cast<unsigned char>(token[0]))) {
                stk.push(stoi(token));
                continue;
            }

            int num2 = stk.top();
            stk.pop();
            int num1 = stk.top();
            stk.pop();

            int result = 0;
            if (token == "+") {
                result = num1 + num2;
            } else if (token == "-") {
                result = num1 - num2;
            } else if (token == "*") {
                result = num1 * num2;
            } else {
                result = num1 / num2;
            }
            stk.push(result);
        }

        return stk.top();
    }
};`,
    },
  },
  "generate-parentheses": {
    name: "Backtracking with balance constraints",
    pattern: "Backtracking",
    sources: ["interview-consensus", "neetcode-contrast"],
    why: "Interviewers almost always want the Catalan-number backtracking story (open/close balance), not a DP table of concatenations. NeetCode Best’s DP is optimal but harder to explain live.",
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
    neetcode: {
      file: "0022-generate-parentheses.cpp",
      name: "Backtracking with copied prefixes",
      time: "O(n · Cₙ)",
      space: "O(n²)",
      comparison: "Both prune invalid prefixes. NeetCode copies the prefix into each recursive call, while the primary backtracks in one string to keep auxiliary space linear.",
      code: `class Solution {
public:
    vector<string> generateParenthesis(int n) {
        vector<string> result;
        generate(n, 0, 0, "", result);
        return result;
    }
private:
    void generate(int n, int open, int close, string str, vector<string>& result) {
        if (open == n && close == n) {
            result.push_back(str);
            return;
        }
        if (open < n) {
            generate(n, open + 1, close, str + '(', result);
        }
        if (open > close) {
            generate(n, open, close + 1, str + ')', result);
        }
    }
};`,
    },
  },
  "daily-temperatures": {
    name: "Monotonic stack of days",
    pattern: "Stack",
    sources: ["interview-consensus", "neetcode-contrast"],
    why: "The standard interview answer is a monotonic decreasing stack of indices. NeetCode Best’s DP framing is less common on whiteboards and hides the stack intuition recruiters listen for.",
    approach: "Keep unresolved days on a stack in nonincreasing temperature order. A warmer day resolves every cooler day on top, and the index difference gives the wait.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        vector<int> wait(temperatures.size(), 0);
        stack<int> pending;
        for (int day = 0; day < ssize(temperatures); ++day) {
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
    neetcode: {
      file: "0739-daily-temperatures.cpp",
      name: "Monotonic stack of day and temperature pairs",
      time: "O(n)",
      space: "O(n)",
      comparison: "Both use a decreasing stack. NeetCode stores day and temperature together; the primary stores only indices and looks temperatures up in the input.",
      code: `class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        int n = temperatures.size();

        stack<pair<int, int>> stk;
        vector<int> result(n);

        for (int i = 0; i < n; i++) {
            int currDay = i;
            int currTemp = temperatures[i];

            while (!stk.empty() && stk.top().second < currTemp) {
                int prevDay = stk.top().first;
                stk.pop();

                result[prevDay] = currDay - prevDay;
            }

            stk.push({currDay, currTemp});
        }

        return result;
    }
};`,
    },
  },
  "car-fleet": {
    name: "Sort and track fleet arrival",
    pattern: "Stack",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Process cars from closest to farthest from the target. A car joins the fleet ahead if it would arrive no later; only a strictly later arrival starts a new fleet.",
    time: "O(n log n)",
    space: "O(n)",
    code: `class Solution {
public:
    int carFleet(int target, vector<int>& position, vector<int>& speed) {
        vector<pair<int, double>> cars;
        for (int i = 0; i < ssize(position); ++i) {
            double distance = target - position[i];
            cars.emplace_back(position[i], distance / speed[i]);
        }
        ranges::sort(cars, greater{});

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
    neetcode: {
      file: "0853-car-fleet.cpp",
      name: "Sort and track fleet arrival",
      time: "O(n log n)",
      space: "O(n)",
      comparison: "Both scan from nearest to farthest. NeetCode sorts ascending and iterates backward; the primary sorts descending and uses a forward range loop.",
      code: `class Solution {
public:
    int carFleet(int target, vector<int>& position, vector<int>& speed) {
        int n = position.size();

        vector<pair<int, double>> cars;
        for (int i = 0; i < n; i++) {
            double time = static_cast<double>(target - position[i]) / speed[i];
            cars.push_back({position[i], time});
        }
        sort(cars.begin(), cars.end());

        double maxTime = 0.0;
        int result = 0;

        for (int i = n - 1; i >= 0; i--) {
            double time = cars[i].second;
            if (time > maxTime) {
                maxTime = time;
                result++;
            }
        }

        return result;
    }
};`,
    },
  },
  "largest-rectangle-in-histogram": {
    name: "Increasing stack with left boundaries",
    pattern: "Stack",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Stack increasing heights with the earliest index each can reach. A shorter bar ends taller rectangles and inherits their left boundary; a final zero closes the rest.",
    time: "O(n)",
    space: "O(n)",
    code: `class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        stack<pair<int, int>> bars;
        int n = ssize(heights), best = 0;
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
    neetcode: {
      file: "0084-largest-rectangle-in-histogram.cpp",
      name: "Increasing stack with a final drain",
      time: "O(n)",
      space: "O(n)",
      comparison: "NeetCode empties the stack in a second loop. The primary uses a final zero to trigger the same work and avoids pushing equal heights twice.",
      code: `class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        stack<pair<int, int>> stk;
        int result = 0;

        for (int i = 0; i < heights.size(); i++) {
            int start = i;

            while (!stk.empty() && stk.top().second > heights[i]) {
                int index = stk.top().first;
                int width = i - index;
                int height = stk.top().second;
                stk.pop();

                result = max(result, height * width);
                start = index;
            }

            stk.push({start, heights[i]});
        }

        while (!stk.empty()) {
            int width = heights.size() - stk.top().first;
            int height = stk.top().second;
            stk.pop();

            result = max(result, height * width);
        }

        return result;
    }
};`,
    },
  },
  "binary-search": {
    name: "Iterative binary search",
    pattern: "Binary Search",
    sources: ["interview-consensus", "neetcode-contrast"],
    why: "Write the loop yourself. NeetCode Best’s built-in / bit-trick framing fails the “implement binary search” interview prompt even when it runs.",
    approach: "Keep the target inside an inclusive search interval if it exists. Each comparison either finds the target or rules out the midpoint and one entire side.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0, high = ssize(nums) - 1;
        while (low <= high) {
            int mid = midpoint(low, high);
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
};`,
    neetcode: {
      file: "0704-binary-search.cpp",
      name: "Iterative binary search",
      time: "O(log n)",
      space: "O(1)",
      comparison: "Both search an inclusive interval. NeetCode explicitly halves the distance between endpoints; the primary uses midpoint for the same overflow-safe calculation.",
      code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] < target) {
                low = mid + 1;
            } else if (nums[mid] > target) {
                high = mid - 1;
            } else {
                return mid;
            }
        }

        return -1;
    }
};`,
    },
  },
  "search-a-2d-matrix": {
    name: "Flattened binary search",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Treat the m rows and n columns as one sorted array. Division and remainder by the column count recover the coordinates without copying the matrix.",
    time: "O(log(m · n))",
    space: "O(1)",
    code: `class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        if (matrix.empty() || matrix[0].empty()) return false;
        int rows = ssize(matrix), cols = ssize(matrix[0]);
        int low = 0, high = rows * cols - 1;
        while (low <= high) {
            int mid = midpoint(low, high);
            int value = matrix[mid / cols][mid % cols];
            if (value == target) return true;
            if (value < target) low = mid + 1;
            else high = mid - 1;
        }
        return false;
    }
};`,
    neetcode: {
      file: "0074-search-a-2d-matrix.cpp",
      name: "Row then column search",
      time: "O(log m + log n)",
      space: "O(1)",
      comparison: "NeetCode locates the row first, then searches its columns. The primary uses one binary search with division and remainder; both take logarithmic time.",
      code: `class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        if (matrix.empty() || matrix[0].empty()) return false;
        int lowRow = 0;
        int highRow = static_cast<int>(matrix.size()) - 1;

        while (lowRow < highRow) {
            int mid = lowRow + (highRow - lowRow) / 2;
            if (matrix[mid][0] == target) {
                return true;
            }
            if (matrix[mid][0] < target && target < matrix[mid + 1][0]) {
                lowRow = mid;
                break;
            }
            if (matrix[mid][0] < target) {
                lowRow = mid + 1;
            } else {
                highRow = mid - 1;
            }
        }

        int lowCol = 0;
        int highCol = matrix[0].size() - 1;

        while (lowCol <= highCol) {
            int mid = lowCol + (highCol - lowCol) / 2;
            if (matrix[lowRow][mid] == target) {
                return true;
            }
            if (matrix[lowRow][mid] < target) {
                lowCol = mid + 1;
            } else {
                highCol = mid - 1;
            }
        }

        return false;
    }
};`,
    },
  },
  "koko-eating-bananas": {
    name: "Binary search on speed",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "A faster speed never needs more hours, so binary search for the slowest feasible speed up to the largest pile M. Round up each pile separately because an hour cannot span piles.",
    time: "O(n log M)",
    space: "O(1)",
    code: `class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int low = 1, high = ranges::max(piles);
        while (low < high) {
            int speed = midpoint(low, high);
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
    neetcode: {
      file: "0875-koko-eating-bananas.cpp",
      name: "Binary search on speed",
      time: "O(n log M)",
      space: "O(1)",
      comparison: "Both binary search on speed. NeetCode uses floating-point ceil and saves the best feasible speed; the primary rounds with integers and converges directly on the answer.",
      code: `class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int n = piles.size();

        int low = 1;
        int high = 0;
        for (int i = 0; i < n; i++) {
            high = max(high, piles[i]);
        }

        int result = high;

        while (low <= high) {
            int k = low + (high - low) / 2;
            long long hours = 0;
            for (int i = 0; i < n; i++) {
                hours += ceil(static_cast<double>(piles[i]) / k);
            }
            if (hours <= h) {
                result = min(result, k);
                high = k - 1;
            } else {
                low = k + 1;
            }
        }

        return result;
    }
};`,
    },
  },
  "find-minimum-in-rotated-sorted-array": {
    name: "Binary search against the right edge",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Compare the midpoint with the right endpoint. A larger midpoint places the minimum strictly to its right; otherwise keep the midpoint as a possible minimum.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
public:
    int findMin(vector<int>& nums) {
        int low = 0, high = ssize(nums) - 1;
        while (low < high) {
            int mid = midpoint(low, high);
            if (nums[mid] > nums[high]) low = mid + 1;
            else high = mid;
        }
        return nums[low];
    }
};`,
    neetcode: {
      file: "0153-find-minimum-in-rotated-sorted-array.cpp",
      name: "Binary search with a running minimum",
      time: "O(log n)",
      space: "O(1)",
      comparison: "NeetCode compares against the smallest value seen so far and records it separately. The primary compares against the right endpoint to keep the minimum inside the search interval.",
      code: `class Solution {
public:
    int findMin(vector<int>& nums) {
        int l = 0;
        int r = static_cast<int>(nums.size()) - 1;
        int res = nums[0];
        while (l <= r) {
            int mid = (r - l) / 2 + l;
            if (nums[mid] >= res) {
                l = mid + 1;
            } else {
                r = mid - 1;
            }
            res = std::min(nums[mid], res);
        }
        return res;
    }
};`,
    },
  },
  "search-in-rotated-sorted-array": {
    name: "Binary search by sorted half",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "At least one half of a rotated array with distinct elements is sorted. Test whether the target lies in that half's value range to decide which half to keep.",
    time: "O(log n)",
    space: "O(1)",
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0, high = ssize(nums) - 1;
        while (low <= high) {
            int mid = midpoint(low, high);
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
    neetcode: {
      file: "0033-search-in-rotated-sorted-array.cpp",
      name: "Binary search by sorted half",
      time: "O(log n)",
      space: "O(1)",
      comparison: "Both identify the sorted half after checking the midpoint. NeetCode includes the midpoint in its value tests; the primary excludes it because equality was already checked.",
      code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) {
                return mid;
            }
            if (nums[low] <= nums[mid]) {
                if (nums[low] <= target && target <= nums[mid]) {
                    high = mid - 1;
                } else {
                    low = mid + 1;
                }
            } else {
                if (nums[mid] <= target && target <= nums[high]) {
                    low = mid + 1;
                } else {
                    high = mid - 1;
                }
            }
        }

        return -1;
    }
};`,
    },
  },
  "time-based-key-value-store": {
    name: "Append-only histories and binary search",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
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

        int low = 0, high = ssize(entries);
        while (low < high) {
            int mid = midpoint(low, high);
            if (entries[mid].first <= timestamp) low = mid + 1;
            else high = mid;
        }
        return low == 0 ? "" : entries[low - 1].second;
    }
};`,
    neetcode: {
      file: "0981-time-based-key-value-store.cpp",
      name: "Append-only histories and binary search",
      time: "O(1) amortized set, O(log(k + 1)) get on average",
      space: "O(n)",
      comparison: "NeetCode returns on an exact timestamp and otherwise uses the final high index. The primary keeps a reference to the history and finds the first later timestamp without repeated key lookups.",
      code: `class TimeMap {
public:
    void set(string key, string value, int timestamp) {
        m[key].push_back({timestamp, value});
    }

    string get(string key, int timestamp) {
        if (m.find(key) == m.end()) {
            return "";
        }

        int low = 0;
        int high = m[key].size() - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (m[key][mid].first < timestamp) {
                low = mid + 1;
            } else if (m[key][mid].first > timestamp) {
                high = mid - 1;
            } else {
                return m[key][mid].second;
            }
        }

        if (high >= 0) {
            return m[key][high].second;
        }
        return "";
    }
private:
    unordered_map<string, vector<pair<int, string>>> m;
};`,
    },
  },
  "median-of-two-sorted-arrays": {
    name: "Binary partition of the shorter array",
    pattern: "Binary Search",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Binary search the shorter array's cut, placing half the combined elements on the left and giving it the extra one for odd totals. When neither left maximum exceeds the opposite right minimum, the boundary values determine the median.",
    time: "O(log(min(m, n) + 1))",
    space: "O(1)",
    code: `class Solution {
public:
    double findMedianSortedArrays(vector<int>& a, vector<int>& b) {
        if (a.size() > b.size()) return findMedianSortedArrays(b, a);
        int m = ssize(a), n = ssize(b);
        int low = 0, high = m;
        while (low <= high) {
            int cutA = midpoint(low, high);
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
    neetcode: {
      file: "0004-median-of-two-sorted-arrays.cpp",
      name: "Binary partition of the shorter array",
      time: "O(log(min(m, n) + 1))",
      space: "O(1)",
      comparison: "Both partition the shorter array. NeetCode checks for a valid partition first and saves the result; the primary handles each misplaced cut first and returns directly when both sides fit.",
      code: `class Solution {
public:
    double findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {
        int m = nums1.size();
        int n = nums2.size();

        if (m > n) {
            return findMedianSortedArrays(nums2, nums1);
        }

        int total = m + n;

        int low = 0;
        int high = m;

        double result = 0.0;

        while (low <= high) {
            int i = low + (high - low) / 2;

            int j = (total + 1) / 2 - i;

            int left1 = (i > 0) ? nums1[i - 1] : INT_MIN;
            int right1 = (i < m) ? nums1[i] : INT_MAX;
            int left2 = (j > 0) ? nums2[j - 1] : INT_MIN;
            int right2 = (j < n) ? nums2[j] : INT_MAX;

            if (left1 <= right2 && left2 <= right1) {
                if (total % 2 == 0) {
                    double lower = max(left1, left2);
                    result = (lower + min(right1, right2)) / 2.0;
                } else {
                    result = max(left1, left2);
                }
                break;
            } else if (left1 > right2) {
                high = i - 1;
            } else {
                low = i + 1;
            }
        }

        return result;
    }
};`,
    },
  },
};

export default arrays;
