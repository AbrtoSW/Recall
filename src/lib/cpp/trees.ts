const trees = {
  "reverse-linked-list": {
    name: "Iterative reversal",
    approach: "Save the next node before reversing each link. The previous pointer always heads the reversed prefix.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* previous = nullptr;
        while (head) {
            ListNode* next = head->next;
            head->next = previous;
            previous = head;
            head = next;
        }
        return previous;
    }
};`,
    alternative: {
      name: "Recursive reversal",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "Reversing the suffix first gives a short recurrence. Prefer iteration on long lists to avoid one stack frame per node.",
      code: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        if (!head || !head->next) return head;
        ListNode* result = reverseList(head->next);
        head->next->next = head;
        head->next = nullptr;
        return result;
    }
};`,
    },
  },
  "merge-two-sorted-lists": {
    name: "Two-pointer merge",
    approach: "Append the smaller front node to a dummy-headed list until one input runs out. The other list is already sorted, so attach it in one step.",
    time: "O(m + n)",
    space: "O(1)",
    code: `class Solution {
public:
    ListNode* mergeTwoLists(ListNode* first, ListNode* second) {
        ListNode dummy(0);
        ListNode* tail = &dummy;
        while (first && second) {
            if (first->val <= second->val) {
                tail->next = first;
                first = first->next;
            } else {
                tail->next = second;
                second = second->next;
            }
            tail = tail->next;
        }
        tail->next = first ? first : second;
        return dummy.next;
    }
};`,
    alternative: {
      name: "Recursive merge",
      time: "O(m + n)",
      space: "O(m + n)",
      tradeoff: "Recursion expresses the choice of the next head directly. The iterative merge avoids stack growth when the two lists interleave.",
      code: `class Solution {
public:
    ListNode* mergeTwoLists(ListNode* first, ListNode* second) {
        if (!first) return second;
        if (!second) return first;
        if (second->val < first->val) swap(first, second);
        first->next = mergeTwoLists(first->next, second);
        return first;
    }
};`,
    },
  },
  "reorder-list": {
    name: "Split, reverse and weave",
    approach: "Split at the midpoint, keeping the middle node in the first half for odd lengths. Reverse the second half and weave its nodes between those of the first.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    void reorderList(ListNode* head) {
        if (!head) return;
        ListNode* slow = head;
        ListNode* fast = head;
        while (fast->next && fast->next->next) {
            slow = slow->next;
            fast = fast->next->next;
        }

        ListNode* current = slow->next;
        slow->next = nullptr;
        ListNode* second = nullptr;
        while (current) {
            ListNode* next = current->next;
            current->next = second;
            second = current;
            current = next;
        }

        ListNode* first = head;
        while (second) {
            ListNode* nextFirst = first->next;
            ListNode* nextSecond = second->next;
            first->next = second;
            second->next = nextFirst;
            first = nextFirst;
            second = nextSecond;
        }
    }
};`,
    alternative: {
      name: "Deque of node pointers",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "A deque makes alternating ends straightforward. Use the in-place weave when extra storage is restricted.",
      code: `class Solution {
public:
    void reorderList(ListNode* head) {
        if (!head) return;
        deque<ListNode*> remaining;
        for (ListNode* node = head->next; node; node = node->next) {
            remaining.push_back(node);
        }
        ListNode* tail = head;
        while (!remaining.empty()) {
            tail->next = remaining.back();
            remaining.pop_back();
            tail = tail->next;
            if (!remaining.empty()) {
                tail->next = remaining.front();
                remaining.pop_front();
                tail = tail->next;
            }
        }
        tail->next = nullptr;
    }
};`,
    },
  },
  "remove-nth-node-from-end-of-list": {
    name: "Fixed-gap pointers",
    approach: "Keep two pointers n nodes apart starting from a dummy head. When the leader reaches the tail of the length-L list, the follower is immediately before the node to remove.",
    time: "O(L)",
    space: "O(1)",
    code: `class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        ListNode dummy(0);
        dummy.next = head;
        ListNode* lead = &dummy;
        ListNode* before = &dummy;
        for (int i = 0; i < n; ++i) {
            lead = lead->next;
        }
        while (lead->next) {
            lead = lead->next;
            before = before->next;
        }
        before->next = before->next->next;
        return dummy.next;
    }
};`,
    alternative: {
      name: "Two-pass length count",
      time: "O(L)",
      space: "O(1)",
      tradeoff: "Counting first makes the removal index explicit. The fixed gap solves the one-pass follow-up without a second traversal from the head.",
      code: `class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        int length = 0;
        for (ListNode* node = head; node; node = node->next) ++length;
        ListNode dummy(0);
        dummy.next = head;
        ListNode* before = &dummy;
        for (int i = 0; i < length - n; ++i) {
            before = before->next;
        }
        before->next = before->next->next;
        return dummy.next;
    }
};`,
    },
  },
  "copy-list-with-random-pointer": {
    name: "Original-to-copy hash map",
    approach: "Create every copy before wiring any links, mapping each original address to its copy. Both forward and backward random links then resolve with one lookup.",
    time: "O(n) average",
    space: "O(n)",
    code: `class Solution {
public:
    Node* copyRandomList(Node* head) {
        unordered_map<Node*, Node*> copies;
        copies[nullptr] = nullptr;
        for (Node* node = head; node; node = node->next) {
            copies[node] = new Node(node->val);
        }
        for (Node* node = head; node; node = node->next) {
            Node* copy = copies[node];
            copy->next = copies[node->next];
            copy->random = copies[node->random];
        }
        return copies[head];
    }
};`,
    alternative: {
      name: "Interleaved copies",
      time: "O(n)",
      space: "O(1)",
      tradeoff: "Insert each copy after its original to save the map, then restore the list. Prefer the map if the input cannot be modified even temporarily.",
      code: `class Solution {
public:
    Node* copyRandomList(Node* head) {
        if (!head) return nullptr;
        for (Node* node = head; node; node = node->next->next) {
            Node* copy = new Node(node->val);
            copy->next = node->next;
            node->next = copy;
        }
        for (Node* node = head; node; node = node->next->next) {
            node->next->random = node->random ? node->random->next : nullptr;
        }

        Node* result = head->next;
        for (Node* node = head; node; node = node->next) {
            Node* copy = node->next;
            node->next = copy->next;
            copy->next = node->next ? node->next->next : nullptr;
        }
        return result;
    }
};`,
    },
  },
  "add-two-numbers": {
    name: "Iterative digit addition",
    approach: "The digits arrive least significant first, so add corresponding digits and carry the tens forward. Continue after both lists end if a final carry remains; space excludes the result.",
    time: "O(max(m, n))",
    space: "O(1)",
    code: `class Solution {
public:
    ListNode* addTwoNumbers(ListNode* first, ListNode* second) {
        ListNode dummy(0);
        ListNode* tail = &dummy;
        int carry = 0;
        while (first || second || carry) {
            int sum = carry;
            if (first) {
                sum += first->val;
                first = first->next;
            }
            if (second) {
                sum += second->val;
                second = second->next;
            }
            tail->next = new ListNode(sum % 10);
            tail = tail->next;
            carry = sum / 10;
        }
        return dummy.next;
    }
};`,
    alternative: {
      name: "Recursive carry propagation",
      time: "O(max(m, n))",
      space: "O(max(m, n))",
      tradeoff: "Recursion builds the result one digit per call. Iteration keeps the same carry logic without the extra call stack.",
      code: `class Solution {
    ListNode* add(ListNode* first, ListNode* second, int carry) {
        if (!first && !second && !carry) return nullptr;
        int sum = carry + (first ? first->val : 0) + (second ? second->val : 0);
        ListNode* digit = new ListNode(sum % 10);
        digit->next = add(first ? first->next : nullptr,
                          second ? second->next : nullptr, sum / 10);
        return digit;
    }

public:
    ListNode* addTwoNumbers(ListNode* first, ListNode* second) {
        return add(first, second, 0);
    }
};`,
    },
  },
  "linked-list-cycle": {
    name: "Floyd's cycle detection",
    approach: "Move one pointer twice as fast as the other. Inside a cycle it gains one position per step and must catch the slower pointer; otherwise it reaches the end.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    bool hasCycle(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;
        while (fast && fast->next) {
            slow = slow->next;
            fast = fast->next->next;
            if (slow == fast) return true;
        }
        return false;
    }
};`,
    alternative: {
      name: "Visited-node hash set",
      time: "O(n) average",
      space: "O(n)",
      tradeoff: "Storing addresses makes a repeat easy to spot and identifies the cycle entrance immediately. For a yes-or-no answer, Floyd's algorithm avoids the set.",
      code: `class Solution {
public:
    bool hasCycle(ListNode* head) {
        unordered_set<ListNode*> visited;
        while (head) {
            if (!visited.insert(head).second) return true;
            head = head->next;
        }
        return false;
    }
};`,
    },
  },
  "find-the-duplicate-number": {
    name: "Floyd's cycle entrance",
    approach: "Treat each value as the next index; the cycle reached from index zero starts at the duplicate because two distinct indices lead there. After Floyd's pointers meet, restart one at zero and advance both one step at a time to find the entrance.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow = 0;
        int fast = 0;
        do {
            slow = nums[slow];
            fast = nums[nums[fast]];
        } while (slow != fast);

        slow = 0;
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[fast];
        }
        return slow;
    }
};`,
    alternative: {
      name: "Binary search on values",
      time: "O(n log n)",
      space: "O(1)",
      tradeoff: "More than mid values at or below mid forces the duplicate into that range. This counting argument is simple, but Floyd's method avoids repeated full scans.",
      code: `class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int low = 1;
        int high = nums.size() - 1;
        while (low < high) {
            int mid = low + (high - low) / 2;
            int count = 0;
            for (int value : nums) {
                if (value <= mid) ++count;
            }
            if (count > mid) high = mid;
            else low = mid + 1;
        }
        return low;
    }
};`,
    },
  },
  "lru-cache": {
    name: "Hash map and recency list",
    approach: "Map keys to iterators in a list ordered by recency, moving hits to the front without invalidating iterators. Evict from the back when capacity c is exceeded; each operation takes constant time on average.",
    time: "O(1) average",
    space: "O(c)",
    code: `class LRUCache {
    using Entries = list<pair<int, int>>;
    size_t capacity;
    Entries entries;
    unordered_map<int, Entries::iterator> positions;

public:
    LRUCache(int capacity) : capacity(capacity) {}

    int get(int key) {
        auto found = positions.find(key);
        if (found == positions.end()) return -1;
        entries.splice(entries.begin(), entries, found->second);
        return found->second->second;
    }

    void put(int key, int value) {
        auto found = positions.find(key);
        if (found != positions.end()) {
            found->second->second = value;
            entries.splice(entries.begin(), entries, found->second);
            return;
        }
        entries.emplace_front(key, value);
        positions[key] = entries.begin();
        if (entries.size() > capacity) {
            positions.erase(entries.back().first);
            entries.pop_back();
        }
    }
};`,
    alternative: {
      name: "Direct-address recency list",
      time: "O(1) per operation",
      space: "O(U + c)",
      tradeoff: "A table of U = 10,001 possible keys guarantees constant-time access after O(U) setup. The hash map scales with capacity c instead of the entire key range.",
      code: `class LRUCache {
    using Entries = list<pair<int, int>>;
    size_t capacity;
    Entries entries;
    vector<Entries::iterator> slots;

public:
    LRUCache(int capacity) : capacity(capacity), slots(10001, entries.end()) {}

    int get(int key) {
        auto entry = slots[key];
        if (entry == entries.end()) return -1;
        entries.splice(entries.begin(), entries, entry);
        return entry->second;
    }

    void put(int key, int value) {
        auto entry = slots[key];
        if (entry != entries.end()) {
            entry->second = value;
            entries.splice(entries.begin(), entries, entry);
            return;
        }
        entries.emplace_front(key, value);
        slots[key] = entries.begin();
        if (entries.size() > capacity) {
            slots[entries.back().first] = entries.end();
            entries.pop_back();
        }
    }
};`,
    },
  },
  "merge-k-sorted-lists": {
    name: "Min-heap merge",
    approach: "Keep the first unmerged node of each nonempty list in a min-heap. Pop the smallest and push its successor, processing n total nodes with at most k candidates at once.",
    time: "O(k + n log(k + 1))",
    space: "O(k)",
    code: `class Solution {
public:
    ListNode* mergeKLists(vector<ListNode*>& lists) {
        auto larger = [](ListNode* a, ListNode* b) {
            return a->val > b->val;
        };
        priority_queue<ListNode*, vector<ListNode*>, decltype(larger)> heap(larger);
        for (ListNode* head : lists) {
            if (head) heap.push(head);
        }

        ListNode dummy(0);
        ListNode* tail = &dummy;
        while (!heap.empty()) {
            ListNode* node = heap.top();
            heap.pop();
            if (node->next) heap.push(node->next);
            tail->next = node;
            tail = node;
        }
        return dummy.next;
    }
};`,
    alternative: {
      name: "Pairwise merge rounds",
      time: "O(k + n log(k + 1))",
      space: "O(1)",
      tradeoff: "Pairwise rounds reuse the input vector as workspace. Prefer the heap to preserve the head slots or emit the smallest node before completing a merge round.",
      code: `class Solution {
    ListNode* merge(ListNode* first, ListNode* second) {
        ListNode dummy(0);
        ListNode* tail = &dummy;
        while (first && second) {
            if (second->val < first->val) swap(first, second);
            tail->next = first;
            tail = first;
            first = first->next;
        }
        tail->next = first ? first : second;
        return dummy.next;
    }

public:
    ListNode* mergeKLists(vector<ListNode*>& lists) {
        int k = lists.size();
        for (int step = 1; step < k; step *= 2) {
            for (int i = 0; i + step < k; i += 2 * step) {
                lists[i] = merge(lists[i], lists[i + step]);
            }
        }
        return k ? lists[0] : nullptr;
    }
};`,
    },
  },
  "reverse-nodes-in-k-group": {
    name: "In-place group reversal",
    approach: "Locate the kth node before changing links so a short final group stays intact. Reverse each full group toward its successor, then use the old first node as the new tail.",
    time: "O(n)",
    space: "O(1)",
    code: `class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        ListNode dummy(0);
        dummy.next = head;
        ListNode* before = &dummy;
        while (before->next) {
            ListNode* last = before;
            for (int i = 0; i < k; ++i) {
                last = last->next;
                if (!last) return dummy.next;
            }

            ListNode* after = last->next;
            ListNode* first = before->next;
            ListNode* current = first;
            ListNode* previous = after;
            while (current != after) {
                ListNode* next = current->next;
                current->next = previous;
                previous = current;
                current = next;
            }
            before->next = last;
            before = first;
        }
        return dummy.next;
    }
};`,
    alternative: {
      name: "Recursive group reversal",
      time: "O(n)",
      space: "O(n / k)",
      tradeoff: "Reversing the suffix first simplifies reconnecting each group. Prefer iteration for the constant-space follow-up, especially when k is small.",
      code: `class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        ListNode* after = head;
        for (int i = 0; i < k; ++i) {
            if (!after) return head;
            after = after->next;
        }
        ListNode* result = reverseKGroup(after, k);
        while (head != after) {
            ListNode* next = head->next;
            head->next = result;
            result = head;
            head = next;
        }
        return result;
    }
};`,
    },
  },
  "invert-binary-tree": {
    name: "Recursive DFS",
    approach: "Swap each node's children and recursively mirror both subtrees. The recursion stack follows one path of height h at a time.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
public:
    TreeNode* invertTree(TreeNode* root) {
        if (!root) return nullptr;
        swap(root->left, root->right);
        invertTree(root->left);
        invertTree(root->right);
        return root;
    }
};`,
    alternative: {
      name: "Breadth-first swaps",
      time: "O(n)",
      space: "O(w)",
      tradeoff: "A queue avoids deep recursion on skewed trees but can hold an entire level of width w. Recursive DFS is shorter and saves space on wide trees.",
      code: `class Solution {
public:
    TreeNode* invertTree(TreeNode* root) {
        queue<TreeNode*> pending;
        if (root) pending.push(root);
        while (!pending.empty()) {
            TreeNode* node = pending.front();
            pending.pop();
            swap(node->left, node->right);
            if (node->left) pending.push(node->left);
            if (node->right) pending.push(node->right);
        }
        return root;
    }
};`,
    },
  },
  "maximum-depth-of-binary-tree": {
    name: "Recursive height calculation",
    approach: "An empty tree has depth zero; every other tree adds one to its deeper child's depth. At most h nodes on a root-to-leaf path are active on the stack.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
public:
    int maxDepth(TreeNode* root) {
        if (!root) return 0;
        return 1 + max(maxDepth(root->left), maxDepth(root->right));
    }
};`,
    alternative: {
      name: "BFS level count",
      time: "O(n)",
      space: "O(w)",
      tradeoff: "Count queue layers to avoid recursion on very deep trees. On wide trees, the maximum level width w can far exceed the DFS stack height.",
      code: `class Solution {
public:
    int maxDepth(TreeNode* root) {
        queue<TreeNode*> pending;
        if (root) pending.push(root);
        int depth = 0;
        while (!pending.empty()) {
            ++depth;
            int width = pending.size();
            while (width--) {
                TreeNode* node = pending.front();
                pending.pop();
                if (node->left) pending.push(node->left);
                if (node->right) pending.push(node->right);
            }
        }
        return depth;
    }
};`,
    },
  },
  "diameter-of-binary-tree": {
    name: "Single-pass postorder DFS",
    approach: "Return each subtree's height in nodes, but score the path through its root in edges by adding the two child heights. Track the largest score anywhere in the tree of height h.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
    int height(TreeNode* node, int& longest) {
        if (!node) return 0;
        int left = height(node->left, longest);
        int right = height(node->right, longest);
        longest = max(longest, left + right);
        return 1 + max(left, right);
    }

public:
    int diameterOfBinaryTree(TreeNode* root) {
        int longest = 0;
        height(root, longest);
        return longest;
    }
};`,
    alternative: {
      name: "Repeated height scans",
      time: "O(n²)",
      space: "O(h)",
      tradeoff: "This baseline separates height and diameter, but rescans every suffix of a skewed tree. Return heights during postorder to avoid quadratic work.",
      code: `class Solution {
    int height(TreeNode* node) {
        if (!node) return 0;
        return 1 + max(height(node->left), height(node->right));
    }

public:
    int diameterOfBinaryTree(TreeNode* root) {
        if (!root) return 0;
        int through = height(root->left) + height(root->right);
        int left = diameterOfBinaryTree(root->left);
        int right = diameterOfBinaryTree(root->right);
        return max({through, left, right});
    }
};`,
    },
  },
  "balanced-binary-tree": {
    name: "Postorder DFS with a sentinel",
    approach: "Compute heights bottom-up, returning -1 as soon as a subtree is unbalanced. This detects imbalance without recomputing heights and uses a stack bounded by tree height h.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
    int height(TreeNode* node) {
        if (!node) return 0;
        int left = height(node->left);
        if (left == -1) return -1;
        int right = height(node->right);
        if (right == -1 || abs(left - right) > 1) return -1;
        return 1 + max(left, right);
    }

public:
    bool isBalanced(TreeNode* root) {
        return height(root) != -1;
    }
};`,
    alternative: {
      name: "Iterative postorder with heights",
      time: "O(n) average",
      space: "O(n)",
      tradeoff: "Schedule each parent after its children to avoid recursion on deep trees. Recursive DFS uses less bookkeeping and needs no height table.",
      code: `class Solution {
public:
    bool isBalanced(TreeNode* root) {
        unordered_map<TreeNode*, int> height{{nullptr, 0}};
        stack<pair<TreeNode*, bool>> pending;
        if (root) pending.emplace(root, false);
        while (!pending.empty()) {
            auto [node, ready] = pending.top();
            pending.pop();
            if (!ready) {
                pending.emplace(node, true);
                if (node->right) pending.emplace(node->right, false);
                if (node->left) pending.emplace(node->left, false);
                continue;
            }
            int left = height.at(node->left);
            int right = height.at(node->right);
            if (abs(left - right) > 1) return false;
            height[node] = 1 + max(left, right);
        }
        return true;
    }
};`,
    },
  },
  "same-tree": {
    name: "Paired recursive DFS",
    approach: "Visit corresponding nodes together and stop when their values or null positions differ. Only the shared portion is traversed, bounded by the smaller tree's size n and height h.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
public:
    bool isSameTree(TreeNode* first, TreeNode* second) {
        if (!first || !second) return first == second;
        return first->val == second->val
            && isSameTree(first->left, second->left)
            && isSameTree(first->right, second->right);
    }
};`,
    alternative: {
      name: "Paired BFS",
      time: "O(n)",
      space: "O(w)",
      tradeoff: "BFS catches shallow differences first and avoids recursive calls. DFS usually needs less memory when the maximum width w is large.",
      code: `class Solution {
public:
    bool isSameTree(TreeNode* first, TreeNode* second) {
        queue<pair<TreeNode*, TreeNode*>> pending;
        pending.emplace(first, second);
        while (!pending.empty()) {
            auto [a, b] = pending.front();
            pending.pop();
            if (!a && !b) continue;
            if (!a || !b || a->val != b->val) return false;
            pending.emplace(a->left, b->left);
            pending.emplace(a->right, b->right);
        }
        return true;
    }
};`,
    },
  },
  "subtree-of-another-tree": {
    name: "DFS with exact subtree matching",
    approach: "Try each of the n nodes as a root and compare its values and shape with the m-node target, stopping at the first mismatch. The call stack follows a path of height at most h.",
    time: "O(n · m)",
    space: "O(h)",
    code: `class Solution {
    bool same(TreeNode* a, TreeNode* b) {
        if (!a || !b) return a == b;
        return a->val == b->val
            && same(a->left, b->left) && same(a->right, b->right);
    }

public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (!subRoot) return true;
        if (!root) return false;
        return same(root, subRoot)
            || isSubtree(root->left, subRoot)
            || isSubtree(root->right, subRoot);
    }
};`,
    alternative: {
      name: "Subtree-size filtering",
      time: "O(n + m)",
      space: "O(h)",
      tradeoff: "Start with direct DFS for clarity, but switch when repeated values cause many near matches. Only compare equal-sized candidates: they cannot overlap, so total comparison work is linear.",
      code: `class Solution {
    int count(TreeNode* node) {
        if (!node) return 0;
        return 1 + count(node->left) + count(node->right);
    }

    bool same(TreeNode* a, TreeNode* b) {
        if (!a || !b) return a == b;
        return a->val == b->val
            && same(a->left, b->left) && same(a->right, b->right);
    }

    int scan(TreeNode* node, TreeNode* target, int size, bool& found) {
        if (!node || found) return 0;
        int left = scan(node->left, target, size, found);
        int right = scan(node->right, target, size, found);
        int total = 1 + left + right;
        if (!found && total == size) found = same(node, target);
        return total;
    }

public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (!subRoot) return true;
        bool found = false;
        scan(root, subRoot, count(subRoot), found);
        return found;
    }
};`,
    },
  },
  "lowest-common-ancestor-of-a-binary-search-tree": {
    name: "Iterative BST descent",
    approach: "Descend only when both targets lie strictly on the same side. The first split or target encountered is their lowest common ancestor, at most h levels down.",
    time: "O(h)",
    space: "O(1)",
    code: `class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        while (root) {
            if (p->val < root->val && q->val < root->val) {
                root = root->left;
            } else if (p->val > root->val && q->val > root->val) {
                root = root->right;
            } else {
                return root;
            }
        }
        return nullptr;
    }
};`,
    alternative: {
      name: "Recursive BST descent",
      time: "O(h)",
      space: "O(h)",
      tradeoff: "Recursion mirrors the split-point rule but saves no comparisons. The loop keeps constant space even in a degenerate BST.",
      code: `class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        if (!root) return nullptr;
        if (root->val > max(p->val, q->val)) {
            return lowestCommonAncestor(root->left, p, q);
        }
        if (root->val < min(p->val, q->val)) {
            return lowestCommonAncestor(root->right, p, q);
        }
        return root;
    }
};`,
    },
  },
  "binary-tree-level-order-traversal": {
    name: "Level-by-level BFS",
    approach: "Freeze the queue size before each level so children added during that pass wait until the next. The queue needs space proportional to the maximum level width w, excluding the output.",
    time: "O(n)",
    space: "O(w)",
    code: `class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> levels;
        queue<TreeNode*> pending;
        if (root) pending.push(root);
        while (!pending.empty()) {
            int width = pending.size();
            levels.emplace_back();
            for (int i = 0; i < width; ++i) {
                TreeNode* node = pending.front();
                pending.pop();
                levels.back().push_back(node->val);
                if (node->left) pending.push(node->left);
                if (node->right) pending.push(node->right);
            }
        }
        return levels;
    }
};`,
    alternative: {
      name: "DFS grouped by depth",
      time: "O(n)",
      space: "O(h)",
      tradeoff: "Left-first DFS fills each level in order using a stack of height h. Choose BFS to finish one level at a time or avoid deep recursion.",
      code: `class Solution {
    void collect(TreeNode* node, size_t depth, vector<vector<int>>& levels) {
        if (!node) return;
        if (depth == levels.size()) levels.emplace_back();
        levels[depth].push_back(node->val);
        collect(node->left, depth + 1, levels);
        collect(node->right, depth + 1, levels);
    }

public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> levels;
        collect(root, 0, levels);
        return levels;
    }
};`,
    },
  },
  "binary-tree-right-side-view": {
    name: "Right-first DFS",
    approach: "Visit right children before left children so the first node reached at each depth is the visible one. The result length identifies the next unseen depth, up to tree height h.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
    void visit(TreeNode* node, size_t depth, vector<int>& view) {
        if (!node) return;
        if (depth == view.size()) view.push_back(node->val);
        visit(node->right, depth + 1, view);
        visit(node->left, depth + 1, view);
    }

public:
    vector<int> rightSideView(TreeNode* root) {
        vector<int> view;
        visit(root, 0, view);
        return view;
    }
};`,
    alternative: {
      name: "Last node per BFS level",
      time: "O(n)",
      space: "O(w)",
      tradeoff: "Read the back of the queue before each level to avoid recursion. DFS saves memory when the maximum width w is much larger than the height.",
      code: `class Solution {
public:
    vector<int> rightSideView(TreeNode* root) {
        vector<int> view;
        queue<TreeNode*> pending;
        if (root) pending.push(root);
        while (!pending.empty()) {
            view.push_back(pending.back()->val);
            int width = pending.size();
            while (width--) {
                TreeNode* node = pending.front();
                pending.pop();
                if (node->left) pending.push(node->left);
                if (node->right) pending.push(node->right);
            }
        }
        return view;
    }
};`,
    },
  },
  "count-good-nodes-in-binary-tree": {
    name: "DFS with a path maximum",
    approach: "Carry the largest ancestor value along each root-to-node path and count the current node if it ties or exceeds that maximum. Each recursive branch keeps its own maximum on a stack of height h.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
    int count(TreeNode* node, int largest) {
        if (!node) return 0;
        int good = node->val >= largest ? 1 : 0;
        largest = max(largest, node->val);
        return good + count(node->left, largest) + count(node->right, largest);
    }

public:
    int goodNodes(TreeNode* root) {
        return count(root, INT_MIN);
    }
};`,
    alternative: {
      name: "Explicit-stack DFS",
      time: "O(n)",
      space: "O(h)",
      tradeoff: "The recursive version passes the maximum naturally. Store node-maximum pairs explicitly if the tree might be too deep for the call stack.",
      code: `class Solution {
public:
    int goodNodes(TreeNode* root) {
        stack<pair<TreeNode*, int>> pending;
        if (root) pending.emplace(root, INT_MIN);
        int good = 0;
        while (!pending.empty()) {
            auto [node, largest] = pending.top();
            pending.pop();
            if (node->val >= largest) ++good;
            largest = max(largest, node->val);
            if (node->right) pending.emplace(node->right, largest);
            if (node->left) pending.emplace(node->left, largest);
        }
        return good;
    }
};`,
    },
  },
  "validate-binary-search-tree": {
    name: "DFS with strict bounds",
    approach: "Carry strict lower and upper bounds from all ancestors, tightening one bound per descent. Wider integer bounds admit both extreme int values, and the recursion depth is the tree height h.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
    bool valid(TreeNode* node, long long low, long long high) {
        if (!node) return true;
        if (node->val <= low || node->val >= high) return false;
        return valid(node->left, low, node->val)
            && valid(node->right, node->val, high);
    }

public:
    bool isValidBST(TreeNode* root) {
        return valid(root, LLONG_MIN, LLONG_MAX);
    }
};`,
    alternative: {
      name: "Iterative inorder validation",
      time: "O(n)",
      space: "O(h)",
      tradeoff: "Strictly increasing inorder values certify the BST without recursion or numeric sentinels. Bounds make each ancestor constraint explicit.",
      code: `class Solution {
public:
    bool isValidBST(TreeNode* root) {
        stack<TreeNode*> pending;
        TreeNode* previous = nullptr;
        while (root || !pending.empty()) {
            while (root) {
                pending.push(root);
                root = root->left;
            }
            root = pending.top();
            pending.pop();
            if (previous && previous->val >= root->val) return false;
            previous = root;
            root = root->right;
        }
        return true;
    }
};`,
    },
  },
  "kth-smallest-element-in-a-bst": {
    name: "Early-stop inorder traversal",
    approach: "An inorder traversal visits BST values in ascending order, so stop at the kth pop. The stack holds at most h pending ancestors in a tree of height h.",
    time: "O(h + k)",
    space: "O(h)",
    code: `class Solution {
public:
    int kthSmallest(TreeNode* root, int k) {
        stack<TreeNode*> pending;
        while (root || !pending.empty()) {
            while (root) {
                pending.push(root);
                root = root->left;
            }
            root = pending.top();
            pending.pop();
            if (--k == 0) return root->val;
            root = root->right;
        }
        return -1;
    }
};`,
    alternative: {
      name: "Sorted inorder array",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "For one query, stop at the kth node. For repeated queries on an unchanged tree, keep the sorted array to answer subsequent ranks in constant time.",
      code: `class Solution {
    void collect(TreeNode* node, vector<int>& values) {
        if (!node) return;
        collect(node->left, values);
        values.push_back(node->val);
        collect(node->right, values);
    }

public:
    int kthSmallest(TreeNode* root, int k) {
        vector<int> values;
        collect(root, values);
        return values[k - 1];
    }
};`,
    },
  },
  "construct-binary-tree-from-preorder-and-inorder-traversal": {
    name: "Recursive splits with an index map",
    approach: "Take each subtree's root from the next preorder entry and split its inorder range at that value. A map of unique values to inorder positions gives constant-time splits on average.",
    time: "O(n) average",
    space: "O(n)",
    code: `class Solution {
    TreeNode* build(const vector<int>& preorder, int& next,
                    const unordered_map<int, int>& position, int begin, int end) {
        if (begin == end) return nullptr;
        int value = preorder[next++];
        int middle = position.at(value);
        TreeNode* root = new TreeNode(value);
        root->left = build(preorder, next, position, begin, middle);
        root->right = build(preorder, next, position, middle + 1, end);
        return root;
    }

public:
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        unordered_map<int, int> position;
        int n = inorder.size();
        for (int i = 0; i < n; ++i) {
            position[inorder[i]] = i;
        }
        int next = 0;
        return build(preorder, next, position, 0, n);
    }
};`,
    alternative: {
      name: "Iterative traversal stack",
      time: "O(n)",
      space: "O(h)",
      tradeoff: "The map makes subtree boundaries easy to explain. To avoid hashing and recursion, pop ancestors in inorder and attach the next right child to the last one popped, using at most h stack entries.",
      code: `class Solution {
public:
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        if (preorder.empty()) return nullptr;
        TreeNode* root = new TreeNode(preorder[0]);
        stack<TreeNode*> ancestors;
        ancestors.push(root);
        size_t next = 0;
        for (size_t i = 1; i < preorder.size(); ++i) {
            TreeNode* child = new TreeNode(preorder[i]);
            TreeNode* parent = ancestors.top();
            if (parent->val != inorder[next]) {
                parent->left = child;
            } else {
                while (!ancestors.empty() && ancestors.top()->val == inorder[next]) {
                    parent = ancestors.top();
                    ancestors.pop();
                    ++next;
                }
                parent->right = child;
            }
            ancestors.push(child);
        }
        return root;
    }
};`,
    },
  },
  "binary-tree-maximum-path-sum": {
    name: "Postorder path gains",
    approach: "A path through a node can take both positive child gains, but a path extending to its parent can take only one. Initialize the best sum to the smallest integer for all-negative trees; h is the tree height.",
    time: "O(n)",
    space: "O(h)",
    code: `class Solution {
    int gain(TreeNode* node, int& best) {
        if (!node) return 0;
        int left = max(0, gain(node->left, best));
        int right = max(0, gain(node->right, best));
        best = max(best, node->val + left + right);
        return node->val + max(left, right);
    }

public:
    int maxPathSum(TreeNode* root) {
        int best = INT_MIN;
        gain(root, best);
        return best;
    }
};`,
    alternative: {
      name: "Iterative postorder with a gain map",
      time: "O(n) average",
      space: "O(n)",
      tradeoff: "An explicit stack avoids recursive overflow on a deep chain. Recursive postorder is simpler and releases child gains as soon as their parent uses them.",
      code: `class Solution {
public:
    int maxPathSum(TreeNode* root) {
        unordered_map<TreeNode*, int> gain{{nullptr, 0}};
        stack<pair<TreeNode*, bool>> pending;
        pending.emplace(root, false);
        int best = INT_MIN;
        while (!pending.empty()) {
            auto [node, ready] = pending.top();
            pending.pop();
            if (!ready) {
                pending.emplace(node, true);
                if (node->right) pending.emplace(node->right, false);
                if (node->left) pending.emplace(node->left, false);
                continue;
            }
            int left = max(0, gain.at(node->left));
            int right = max(0, gain.at(node->right));
            best = max(best, node->val + left + right);
            gain[node] = node->val + max(left, right);
        }
        return best;
    }
};`,
    },
  },
  "serialize-and-deserialize-binary-tree": {
    name: "Preorder with null markers",
    approach: "Write nodes in preorder with a marker for every missing child so different shapes never share an encoding. Read the same stream recursively, consuming one complete subtree per call.",
    time: "O(n)",
    space: "O(n)",
    code: `class Codec {
    void write(TreeNode* node, ostringstream& out) {
        if (!node) {
            out << "# ";
            return;
        }
        out << node->val << ' ';
        write(node->left, out);
        write(node->right, out);
    }

    TreeNode* read(istringstream& in) {
        string token;
        if (!(in >> token) || token == "#") return nullptr;
        TreeNode* node = new TreeNode(stoi(token));
        node->left = read(in);
        node->right = read(in);
        return node;
    }

public:
    string serialize(TreeNode* root) {
        ostringstream out;
        write(root, out);
        return out.str();
    }

    TreeNode* deserialize(string data) {
        istringstream in(data);
        return read(in);
    }
};`,
    alternative: {
      name: "Level-order codec",
      time: "O(n)",
      space: "O(n)",
      tradeoff: "BFS avoids deep recursion by reading two child tokens per queued parent. Preorder has simpler reconstruction; both versions buffer the encoded text.",
      code: `class Codec {
    TreeNode* read(istringstream& in) {
        string token;
        if (!(in >> token) || token == "#") return nullptr;
        return new TreeNode(stoi(token));
    }

public:
    string serialize(TreeNode* root) {
        ostringstream out;
        queue<TreeNode*> pending;
        pending.push(root);
        while (!pending.empty()) {
            TreeNode* node = pending.front();
            pending.pop();
            if (!node) {
                out << "# ";
                continue;
            }
            out << node->val << ' ';
            pending.push(node->left);
            pending.push(node->right);
        }
        return out.str();
    }

    TreeNode* deserialize(string data) {
        istringstream in(data);
        TreeNode* root = read(in);
        queue<TreeNode*> pending;
        if (root) pending.push(root);
        while (!pending.empty()) {
            TreeNode* node = pending.front();
            pending.pop();
            node->left = read(in);
            node->right = read(in);
            if (node->left) pending.push(node->left);
            if (node->right) pending.push(node->right);
        }
        return root;
    }
};`,
    },
  },
  "implement-trie-prefix-tree": {
    name: "Fixed-alphabet trie",
    approach: "Follow one edge per character, marking complete words to distinguish them from prefixes. Each operation visits at most L characters, and storage grows with the number P of distinct prefixes.",
    time: "O(L)",
    space: "O(P)",
    code: `class Trie {
    struct Branch {
        unique_ptr<Branch> children[26];
        bool terminal = false;
    };
    Branch root;

    const Branch* follow(const string& text) const {
        const Branch* node = &root;
        for (char letter : text) {
            node = node->children[letter - 'a'].get();
            if (!node) return nullptr;
        }
        return node;
    }

public:
    Trie() = default;

    void insert(string word) {
        Branch* node = &root;
        for (char letter : word) {
            auto& child = node->children[letter - 'a'];
            if (!child) child = make_unique<Branch>();
            node = child.get();
        }
        node->terminal = true;
    }

    bool search(string word) {
        const Branch* node = follow(word);
        return node && node->terminal;
    }

    bool startsWith(string prefix) {
        return follow(prefix) != nullptr;
    }
};`,
    alternative: {
      name: "Sparse ordered-map trie",
      time: "O(L log(σ + 1))",
      space: "O(P)",
      tradeoff: "Array indexing is fastest to explain for 26 letters. With a large alphabet of size σ, ordered maps store only existing edges but add lookup costs.",
      code: `class Trie {
    struct Branch {
        map<char, unique_ptr<Branch>> children;
        bool terminal = false;
    };
    Branch root;

    const Branch* follow(const string& text) const {
        const Branch* node = &root;
        for (char letter : text) {
            auto found = node->children.find(letter);
            if (found == node->children.end()) return nullptr;
            node = found->second.get();
        }
        return node;
    }

public:
    Trie() = default;

    void insert(string word) {
        Branch* node = &root;
        for (char letter : word) {
            auto& child = node->children[letter];
            if (!child) child = make_unique<Branch>();
            node = child.get();
        }
        node->terminal = true;
    }

    bool search(string word) {
        const Branch* node = follow(word);
        return node && node->terminal;
    }

    bool startsWith(string prefix) {
        return follow(prefix) != nullptr;
    }
};`,
    },
  },
  "design-add-and-search-words-data-structure": {
    name: "Trie with wildcard DFS",
    approach: "Follow literal letters directly and try each existing child at a dot, stopping on the first match. Insertion is linear in length L; search can branch at d dots, with space for P stored prefixes and the recursion stack.",
    time: "O(L · 26^d)",
    space: "O(P + L)",
    code: `class WordDictionary {
    struct Branch {
        unique_ptr<Branch> children[26];
        bool terminal = false;
    };
    Branch root;

    bool matches(const Branch* node, const string& word, size_t index) {
        if (index == word.size()) return node->terminal;
        char letter = word[index];
        if (letter != '.') {
            const auto& child = node->children[letter - 'a'];
            return child && matches(child.get(), word, index + 1);
        }
        for (const auto& child : node->children) {
            if (child && matches(child.get(), word, index + 1)) return true;
        }
        return false;
    }

public:
    WordDictionary() = default;

    void addWord(string word) {
        Branch* node = &root;
        for (char letter : word) {
            auto& child = node->children[letter - 'a'];
            if (!child) child = make_unique<Branch>();
            node = child.get();
        }
        node->terminal = true;
    }

    bool search(string word) {
        return matches(&root, word, 0);
    }
};`,
    alternative: {
      name: "Length-bucket scan",
      time: "O(1 + k · L) search",
      space: "O(S)",
      tradeoff: "Bucket S stored characters by word length for simple O(L) amortized inserts. Searching k words of the same length can be slow; prefer trie pruning for many queries.",
      code: `class WordDictionary {
    vector<vector<string>> buckets;

    bool matches(const string& word, const string& pattern) {
        for (size_t i = 0; i < word.size(); ++i) {
            if (pattern[i] != '.' && pattern[i] != word[i]) return false;
        }
        return true;
    }

public:
    WordDictionary() = default;

    void addWord(string word) {
        size_t length = word.size();
        if (length >= buckets.size()) buckets.resize(length + 1);
        buckets[length].push_back(word);
    }

    bool search(string word) {
        if (word.size() >= buckets.size()) return false;
        for (const string& candidate : buckets[word.size()]) {
            if (matches(candidate, word)) return true;
        }
        return false;
    }
};`,
    },
  },
  "word-search-ii": {
    name: "Trie-guided backtracking",
    approach: "Build a trie from S dictionary characters, then backtrack from each of B cells only along valid prefixes up to maximum word length L. Temporarily mark visited cells and clear matched word indices to prevent duplicate results.",
    time: "O(S + B · 3^L)",
    space: "O(S + L)",
    code: `class Solution {
    struct Branch {
        unique_ptr<Branch> children[26];
        int wordIndex = -1;
    };

    void explore(vector<vector<char>>& board, int row, int col, Branch* parent,
                 const vector<string>& words, vector<string>& result) {
        if (row < 0 || row >= (int)board.size() ||
            col < 0 || col >= (int)board[row].size()) return;
        char letter = board[row][col];
        if (letter == '#') return;
        Branch* node = parent->children[letter - 'a'].get();
        if (!node) return;

        if (node->wordIndex != -1) {
            result.push_back(words[node->wordIndex]);
            node->wordIndex = -1;
        }
        board[row][col] = '#';
        explore(board, row - 1, col, node, words, result);
        explore(board, row + 1, col, node, words, result);
        explore(board, row, col - 1, node, words, result);
        explore(board, row, col + 1, node, words, result);
        board[row][col] = letter;
    }

public:
    vector<string> findWords(vector<vector<char>>& board, vector<string>& words) {
        Branch root;
        for (int i = 0; i < (int)words.size(); ++i) {
            Branch* node = &root;
            for (char letter : words[i]) {
                auto& child = node->children[letter - 'a'];
                if (!child) child = make_unique<Branch>();
                node = child.get();
            }
            node->wordIndex = i;
        }

        vector<string> result;
        for (int row = 0; row < (int)board.size(); ++row) {
            for (int col = 0; col < (int)board[row].size(); ++col) {
                explore(board, row, col, &root, words, result);
            }
        }
        return result;
    }
};`,
    alternative: {
      name: "Backtracking per word",
      time: "O(W · B · 3^L)",
      space: "O(L)",
      tradeoff: "For a few words, separate searches save trie storage. This baseline can time out for large dictionaries because it repeats shared prefixes across W words.",
      code: `class Solution {
    bool match(vector<vector<char>>& board, int row, int col,
               const string& word, size_t index) {
        if (row < 0 || row >= (int)board.size() ||
            col < 0 || col >= (int)board[row].size() ||
            board[row][col] != word[index]) return false;
        if (index + 1 == word.size()) return true;

        board[row][col] = '#';
        bool found = match(board, row - 1, col, word, index + 1)
                  || match(board, row + 1, col, word, index + 1)
                  || match(board, row, col - 1, word, index + 1)
                  || match(board, row, col + 1, word, index + 1);
        board[row][col] = word[index];
        return found;
    }

    bool exists(vector<vector<char>>& board, const string& word) {
        for (int row = 0; row < (int)board.size(); ++row) {
            for (int col = 0; col < (int)board[row].size(); ++col) {
                if (match(board, row, col, word, 0)) return true;
            }
        }
        return false;
    }

public:
    vector<string> findWords(vector<vector<char>>& board, vector<string>& words) {
        vector<string> result;
        for (const string& word : words) {
            if (exists(board, word)) result.push_back(word);
        }
        return result;
    }
};`,
    },
  },
};

export default trees;
