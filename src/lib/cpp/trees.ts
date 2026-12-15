const trees = {
  "reverse-linked-list": {
    name: "Iterative reversal",
    pattern: "Linked List",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0206-reverse-linked-list.cpp",
      name: "Iterative reversal",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both reverse links in place. NeetCode returns early for empty and single-node lists, while the primary loop handles both without a special case.",
      code: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        if (head == nullptr || head->next == nullptr)
            return head;

        ListNode* prev = nullptr;
        ListNode* curr = head;

        while (curr != nullptr) {
            ListNode* temp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = temp;
        }
        return prev;
    }
};`,
    },
  },
  "merge-two-sorted-lists": {
    name: "Two-pointer merge",
    pattern: "Linked List",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0021-merge-two-sorted-lists.cpp",
      name: "Two-pointer merge",
      time: "O(m + n)",
      space: "O(1)",
      comparison: "Both merge behind a dummy node and take from the first list on ties. NeetCode handles empty lists up front; the primary uses its final splice for those cases too.",
      code: `class Solution {
public:
    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
        if (list1 == nullptr && list2 == nullptr) {
            return nullptr;
        }
        if (list1 == nullptr) {
            return list2;
        }
        if (list2 == nullptr) {
            return list1;
        }

        ListNode sentinel(0);
        ListNode* dummy = &sentinel;
        ListNode* curr = dummy;
        while (list1 != nullptr && list2 != nullptr) {
            if (list1->val <= list2->val) {
                curr->next = list1;
                list1 = list1->next;
            } else {
                curr->next = list2;
                list2 = list2->next;
            }
            curr = curr->next;
        }

        if (list1 == nullptr) {
            curr->next = list2;
        } else {
            curr->next = list1;
        }

        return dummy->next;
    }
};`,
    },
  },
  "reorder-list": {
    name: "Split, reverse and weave",
    pattern: "Linked List",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0143-reorder-list.cpp",
      name: "Split, reverse and weave",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both split, reverse and weave. NeetCode puts the odd middle node in the second half and stops when the first runs out; the primary keeps it in the first half.",
      code: `class Solution {
public:
    void reorderList(ListNode* head) {
        if (!head || !head->next) {
            return;
        }

        ListNode* prev = nullptr;
        ListNode* slow = head;
        ListNode* fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            prev = slow;
            slow = slow->next;
            fast = fast->next->next;
        }

        prev->next = nullptr;

        ListNode* l1 = head;
        ListNode* l2 = reverse(slow);

        merge(l1, l2);
    }
private:
    ListNode* reverse(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;

        while (curr != nullptr) {
            ListNode* next = curr->next;
            curr->next = prev;
            prev = curr;
            curr = next;
        }

        return prev;
    }
    void merge(ListNode* l1, ListNode* l2) {
        while (l1 != nullptr) {
            ListNode* p1 = l1->next;
            ListNode* p2 = l2->next;

            l1->next = l2;
            if (p1 == nullptr) {
                break;
            }
            l2->next = p1;

            l1 = p1;
            l2 = p2;
        }
    }
};`,
    },
  },
  "remove-nth-node-from-end-of-list": {
    name: "Fixed-gap pointers",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0019-remove-nth-node-from-end-of-list.cpp",
      name: "Fixed-gap pointers",
      time: "O(L)",
      space: "O(1)",
      comparison: "Both keep a gap of n nodes. NeetCode handles head removal separately, while the primary dummy node makes every removal the same splice.",
      code: `class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        if (!head || !head->next) {
            return nullptr;
        }

        ListNode* slow = head;
        ListNode* fast = head;

        while (n > 0) {
            fast = fast->next;
            n--;
        }

        if (fast == nullptr) {
            return head->next;
        }

        while (fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next;
        }

        slow->next = slow->next->next;
        return head;
    }
};`,
    },
  },
  "copy-list-with-random-pointer": {
    name: "Original-to-copy hash map",
    pattern: "Linked List",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0138-copy-list-with-random-pointer.cpp",
      name: "Original-to-copy hash map",
      time: "O(n) average",
      space: "O(n)",
      comparison: "Both use two passes and a hash map. The primary maps null explicitly; NeetCode relies on operator[] inserting a null pointer for a missing key.",
      code: `class Solution {
public:
    Node* copyRandomList(Node* head) {
        unordered_map<Node*, Node*> nodes;
        Node* curr = head;

        while (curr != nullptr) {
            nodes[curr] = new Node(curr->val);
            curr = curr->next;
        }

        curr = head;
        while (curr != nullptr) {
            nodes[curr]->next = nodes[curr->next];
            nodes[curr]->random = nodes[curr->random];
            curr = curr->next;
        }
        return nodes[head];
    }
};`,
    },
  },
  "add-two-numbers": {
    name: "Iterative digit addition",
    pattern: "Linked List",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0002-add-two-numbers.cpp",
      name: "Iterative digit addition",
      time: "O(max(m, n))",
      space: "O(1)",
      comparison: "Both add digits with a carry. NeetCode appends a final 1 separately, while the primary keeps looping until the carry is zero.",
      code: `class Solution {
public:
    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {
        ListNode sentinel(0);
        ListNode* dummy = &sentinel;

        ListNode* curr = dummy;
        int carry = 0;

        while (l1 != nullptr || l2 != nullptr) {
            int val1 = (l1 != nullptr) ? l1->val : 0;
            int val2 = (l2 != nullptr) ? l2->val : 0;

            int sum = val1 + val2 + carry;
            carry = sum / 10;

            curr->next = new ListNode(sum % 10);
            curr = curr->next;

            if (l1 != nullptr) {
                l1 = l1->next;
            }
            if (l2 != nullptr) {
                l2 = l2->next;
            }
        }

        if (carry == 1) {
            curr->next = new ListNode(1);
        }

        return dummy->next;
    }
};`,
    },
  },
  "linked-list-cycle": {
    name: "Floyd's cycle detection",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0141-linked-list-cycle.cpp",
      name: "Floyd's cycle detection",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both use Floyd's pointers. NeetCode checks for two successors before advancing, while the primary lets the fast pointer land on null and checks it on the next iteration.",
      code: `class Solution {
public:
    bool hasCycle(ListNode* head) {
        if (head == nullptr) {
            return false;
        }

        ListNode* slow = head;
        ListNode* fast = head;

        while (fast->next != nullptr && fast->next->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
            if (slow == fast) {
                return true;
            }
        }

        return false;
    }
};`,
    },
  },
  "find-the-duplicate-number": {
    name: "Floyd's cycle entrance",
    pattern: "Two Pointers",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0287-find-the-duplicate-number.cpp",
      name: "Floyd's cycle entrance",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both find the same cycle entrance. NeetCode takes the first steps during initialization; the primary uses a do-while loop so both pointers visibly start at zero.",
      code: `class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow = nums[0];
        int fast = nums[nums[0]];

        while (slow != fast) {
            slow = nums[slow];
            fast = nums[nums[fast]];
        }

        slow = 0;
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[fast];
        }
        return slow;
    }
};`,
    },
  },
  "lru-cache": {
    name: "Hash map and recency list",
    pattern: "Design",
    sources: ["neetcode-best", "interview-consensus"],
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
        if (auto found = positions.find(key); found != positions.end()) {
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
    neetcode: {
      file: "0146-lru-cache.cpp",
      name: "Hash map and sentinel nodes",
      time: "O(1) average",
      space: "O(c)",
      comparison: "Both combine hashing with a doubly linked list. The primary uses list::splice to move entries; NeetCode wires sentinel nodes by hand, useful when asked to implement the list too.",
      code: `class LRUCache {
    struct Node {
        int k, val;
        Node* prev = nullptr;
        Node* next = nullptr;
        Node(int key, int value) : k(key), val(value) {}
    };

public:
    LRUCache(int capacity) {
        cap = capacity;

        left = make_unique<Node>(0, 0);
        right = make_unique<Node>(0, 0);

        left->next = right.get();
        right->prev = left.get();
    }

    int get(int key) {
        if (cache.find(key) != cache.end()) {
            remove(cache[key].get());
            insert(cache[key].get());
            return cache[key]->val;
        }
        return -1;
    }

    void put(int key, int value) {
        if (cache.find(key) != cache.end()) {
            remove(cache[key].get());
        }
        cache[key] = make_unique<Node>(key, value);
        insert(cache[key].get());

        if (cache.size() > cap) {
            Node* lru = left->next;
            remove(lru);
            cache.erase(lru->k);
        }
    }
private:
    size_t cap;
    unordered_map<int, unique_ptr<Node>> cache;
    unique_ptr<Node> left;
    unique_ptr<Node> right;

    void remove(Node* node) {
        Node* prev = node->prev;
        Node* next = node->next;

        prev->next = next;
        next->prev = prev;
    }

    void insert(Node* node) {
        Node* prev = right->prev;
        Node* next = right.get();

        prev->next = node;
        next->prev = node;

        node->prev = prev;
        node->next = next;
    }
};`,
    },
  },
  "merge-k-sorted-lists": {
    name: "Min-heap merge",
    pattern: "Heap",
    sources: ["interview-consensus", "neetcode-contrast"],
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
    neetcode: {
      file: "0023-merge-k-sorted-lists.cpp",
      name: "Pairwise divide and conquer",
      time: "O(k + n log(k + 1))",
      space: "O(1)",
      comparison: "NeetCode merges opposite ends of the active list range in rounds, reusing the vector as workspace. The primary heap can emit nodes immediately but holds up to k candidates.",
      code: `class Solution {
public:
    ListNode* mergeKLists(vector<ListNode*>& lists) {
        int n = lists.size();
        if (n == 0) {
            return nullptr;
        }

        while (n > 1) {
            for (int i = 0; i < n / 2; i++) {
                lists[i] = mergeTwoLists(lists[i], lists[n - i - 1]);
            }
            n = (n + 1) / 2;
        }

        return lists.front();
    }
private:
    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
        if (list1 == nullptr && list2 == nullptr) {
            return nullptr;
        }
        if (list1 == nullptr) {
            return list2;
        }
        if (list2 == nullptr) {
            return list1;
        }

        ListNode* head = nullptr;
        if (list1->val <= list2->val) {
            head = list1;
            list1 = list1->next;
        } else {
            head = list2;
            list2 = list2->next;
        }
        ListNode* curr = head;

        while (list1 != nullptr && list2 != nullptr) {
            if (list1->val <= list2->val) {
                curr->next = list1;
                list1 = list1->next;
            } else {
                curr->next = list2;
                list2 = list2->next;
            }
            curr = curr->next;
        }

        if (list1 == nullptr) {
            curr->next = list2;
        } else {
            curr->next = list1;
        }

        return head;
    }
};`,
    },
  },
  "reverse-nodes-in-k-group": {
    name: "In-place group reversal",
    pattern: "Linked List",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0025-reverse-nodes-in-k-group.cpp",
      name: "Group reversal by front insertion",
      time: "O(n)",
      space: "O(1)",
      comparison: "Both reverse complete groups in place. NeetCode repeatedly moves the next node to the front, while the primary reverses each link toward the next group.",
      code: `class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        ListNode sentinel(0);
        ListNode* dummy = &sentinel;
        dummy->next = head;

        ListNode* prev = dummy;
        ListNode* curr = dummy->next;

        while (curr != nullptr) {
            ListNode* end = curr;
            for (int i = 0; i < k; ++i) {
                if (!end) return dummy->next;
                end = end->next;
            }
            for (int count = k; count > 1; --count) {
                ListNode* temp = prev->next;
                prev->next = curr->next;
                curr->next = curr->next->next;
                prev->next->next = temp;
            }
            prev = curr;
            curr = curr->next;
        }
        return dummy->next;
    }
};`,
    },
  },
  "invert-binary-tree": {
    name: "Recursive DFS",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0226-invert-binary-tree.cpp",
      name: "Recursive DFS",
      time: "O(n)",
      space: "O(h)",
      comparison: "The primary and NeetCode use the same preorder DFS: swap both children before descending. Neither allocates a second tree.",
      code: `class Solution {
public:
    TreeNode* invertTree(TreeNode* root) {
        if (root == nullptr) {
            return nullptr;
        }
        swap(root->left, root->right);
        invertTree(root->left);
        invertTree(root->right);
        return root;
    }
};`,
    },
  },
  "maximum-depth-of-binary-tree": {
    name: "Recursive height calculation",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0104-maximum-depth-of-binary-tree.cpp",
      name: "Iterative preorder DFS",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both use DFS. NeetCode tracks depths on an explicit stack, avoiding recursive calls on long chains; the primary returns heights directly.",
      code: `class Solution {
public:
    int maxDepth(TreeNode* root) {
        if (root == nullptr) return 0;

        stack<pair<TreeNode*, int>> s;
        int ans = 1, depth = 1;
        s.push({root, depth});
        while (!s.empty()) {
            root = s.top().first;
            depth = s.top().second;

            ans = max(ans, depth);
            s.pop();
            if (root->left) s.push({root->left, depth + 1});
            if (root->right) s.push({root->right, depth + 1});
        }
        return ans;
    }
};`,
    },
  },
  "diameter-of-binary-tree": {
    name: "Single-pass postorder DFS",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0543-diameter-of-binary-tree.cpp",
      name: "Single-pass postorder DFS",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both the primary and NeetCode update the diameter in postorder. Each returns one branch height to its parent but adds both heights when scoring a path.",
      code: `class Solution {
public:
    int diameterOfBinaryTree(TreeNode* root) {
        int result = 0;
        dfs(root, result);
        return result;
    }
private:
    int dfs(TreeNode* root, int& result) {
        if (root == nullptr) {
            return 0;
        }

        int left = dfs(root->left, result);
        int right = dfs(root->right, result);

        result = max(result, left + right);
        return 1 + max(left, right);
    }
};`,
    },
  },
  "balanced-binary-tree": {
    name: "Postorder DFS with a sentinel",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0110-balanced-binary-tree.cpp",
      name: "Postorder DFS with a height output",
      time: "O(n)",
      space: "O(h)",
      comparison: "NeetCode returns a boolean and writes the height through a reference, using -1 for an empty tree. The primary uses zero for empty and reserves -1 for imbalance.",
      code: `class Solution {
public:
    bool isBalanced(TreeNode* root) {
        int height = 0;
        return dfs(root, height);
    }
private:
    bool dfs(TreeNode* root, int& height) {
        if (root == nullptr) {
            height = -1;
            return true;
        }

        int left = 0;
        int right = 0;

        if (!dfs(root->left, left) || !dfs(root->right, right)) {
            return false;
        }
        if (abs(left - right) > 1) {
            return false;
        }

        height = 1 + max(left, right);
        return true;
    }
};`,
    },
  },
  "same-tree": {
    name: "Paired recursive DFS",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0100-same-tree.cpp",
      name: "Paired recursive DFS",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both compare corresponding nodes recursively. NeetCode spells out both null cases, while the primary uses pointer equality when either node is missing.",
      code: `class Solution {
public:
    bool isSameTree(TreeNode* p, TreeNode* q) {
        if (p == nullptr && q == nullptr) {
            return true;
        }
        if (p == nullptr || q == nullptr) {
            return false;
        }
        if (p->val != q->val) {
            return false;
        }
        return isSameTree(p->left, q->left) && isSameTree(p->right, q->right);
    }
};`,
    },
  },
  "subtree-of-another-tree": {
    name: "DFS with exact subtree matching",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0572-subtree-of-another-tree.cpp",
      name: "DFS with exact subtree matching",
      time: "O(n · m)",
      space: "O(h)",
      comparison: "Both try an exact match at each candidate root. NeetCode returns early on a match; the primary uses short-circuit OR, with the same worst case on repeated values.",
      code: `class Solution {
public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (!subRoot) return true;
        if (root == nullptr) {
            return false;
        }
        if (isSame(root, subRoot)) {
            return true;
        }
        return isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot);
    }
private:
    bool isSame(TreeNode* root, TreeNode* subRoot) {
        if (root == nullptr && subRoot == nullptr) {
            return true;
        }
        if (root == nullptr || subRoot == nullptr) {
            return false;
        }
        if (root->val != subRoot->val) {
            return false;
        }
        return isSame(root->left, subRoot->left) && isSame(root->right, subRoot->right);
    }
};`,
    },
  },
  "lowest-common-ancestor-of-a-binary-search-tree": {
    name: "Iterative BST descent",
    pattern: "Iteration",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0235-lowest-common-ancestor-of-a-binary-search-tree.cpp",
      name: "Recursive BST descent",
      time: "O(h)",
      space: "O(h)",
      comparison: "Both descend until the targets split. The primary loop avoids the recursive stack that NeetCode can build on a skewed BST.",
      code: `class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        if (!root) return nullptr;
        if (p->val < root->val && q->val < root->val) {
            return lowestCommonAncestor(root->left, p, q);
        } else if (p->val > root->val && q->val > root->val) {
            return lowestCommonAncestor(root->right, p, q);
        } else {
            return root;
        }
    }
};`,
    },
  },
  "binary-tree-level-order-traversal": {
    name: "Level-by-level BFS",
    pattern: "Tree BFS",
    sources: ["neetcode-best", "interview-consensus"],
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
            auto width = pending.size();
            auto& level = levels.emplace_back();
            level.reserve(width);
            for (size_t i = 0; i < width; ++i) {
                TreeNode* node = pending.front();
                pending.pop();
                level.push_back(node->val);
                if (node->left) pending.push(node->left);
                if (node->right) pending.push(node->right);
            }
        }
        return levels;
    }
};`,
    neetcode: {
      file: "0102-binary-tree-level-order-traversal.cpp",
      name: "Level-by-level BFS",
      time: "O(n)",
      space: "O(w)",
      comparison: "Both snapshot the queue width. NeetCode builds a temporary level and copies it into the result, while the primary fills the output level directly.",
      code: `class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> result;

        if (root == nullptr) {
            return result;
        }

        queue<TreeNode*> q;
        q.push(root);

        while (!q.empty()) {
            int count = q.size();
            vector<int> curr;

            for (int i = 0; i < count; i++) {
                TreeNode* node = q.front();
                q.pop();

                curr.push_back(node->val);

                if (node->left != nullptr) {
                    q.push(node->left);
                }
                if (node->right != nullptr) {
                    q.push(node->right);
                }
            }

            result.push_back(curr);
        }

        return result;
    }
};`,
    },
  },
  "binary-tree-right-side-view": {
    name: "Right-first DFS",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0199-binary-tree-right-side-view.cpp",
      name: "Right-first BFS",
      time: "O(n)",
      space: "O(w)",
      comparison: "Both record the first node at each depth in right-first order. NeetCode's BFS avoids recursion but uses space proportional to maximum width w, while the primary DFS uses height h.",
      code: `class Solution {
public:
    vector<int> rightSideView(TreeNode* root) {
        if (root == nullptr) {
            return {};
        }

        queue<TreeNode*> q;
        q.push(root);

        vector<int> result;

        while (!q.empty()) {
            int count = q.size();

            for (int i = count; i > 0; i--) {
                TreeNode* node = q.front();
                q.pop();

                if (i == count) {
                    result.push_back(node->val);
                }

                if (node->right != nullptr) {
                    q.push(node->right);
                }
                if (node->left != nullptr) {
                    q.push(node->left);
                }
            }
        }

        return result;
    }
};`,
    },
  },
  "count-good-nodes-in-binary-tree": {
    name: "DFS with a path maximum",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "1448-count-good-nodes-in-binary-tree.cpp",
      name: "DFS with a path maximum",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both carry a path maximum. NeetCode starts at the root value and increments a shared count; the primary starts at the minimum integer and sums subtree counts.",
      code: `class Solution {
public:
    int goodNodes(TreeNode* root) {
        if (!root) return 0;
        int result = 0;
        dfs(root, root->val, result);
        return result;
    }
private:
    void dfs(TreeNode* root, int maxSoFar, int& result) {
        if (root == nullptr) {
            return;
        }

        if (root->val >= maxSoFar) {
            result++;
        }

        dfs(root->left, max(maxSoFar, root->val), result);
        dfs(root->right, max(maxSoFar, root->val), result);
    }
};`,
    },
  },
  "validate-binary-search-tree": {
    name: "DFS with strict bounds",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0098-validate-binary-search-tree.cpp",
      name: "DFS with strict bounds",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both narrow strict bounds during DFS. NeetCode recurses when a value is inside the range, while the primary rejects out-of-range values first.",
      code: `class Solution {
public:
    bool isValidBST(TreeNode* root) {
        return helper(root, LLONG_MIN, LLONG_MAX);
    }
private:
    bool helper(TreeNode* root, long long left, long long right) {
        if (!root)
            return true;
        if (root->val < right && root->val > left) {
            return helper(root->left, left, root->val) && helper(root->right, root->val, right);
        }
        return false;
    }
};`,
    },
  },
  "kth-smallest-element-in-a-bst": {
    name: "Early-stop inorder traversal",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0230-kth-smallest-element-in-a-bst.cpp",
      name: "Recursive inorder traversal",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both visit nodes in sorted order. The primary stops on the kth pop; NeetCode returns from the matching recursive call, but ancestors can still explore other subtrees.",
      code: `class Solution {
public:
    int kthSmallest(TreeNode* root, int k) {
        int result = 0;
        inorder(root, k, result);
        return result;
    }
private:
    void inorder(TreeNode* root, int& k, int& result) {
        if (root == nullptr) {
            return;
        }
        inorder(root->left, k, result);
        k--;
        if (k == 0) {
            result = root->val;
            return;
        }
        inorder(root->right, k, result);
    }
};`,
    },
  },
  "construct-binary-tree-from-preorder-and-inorder-traversal": {
    name: "Recursive splits with an index map",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
        position.reserve(inorder.size());
        int n = ssize(inorder);
        for (int i = 0; i < n; ++i) {
            position[inorder[i]] = i;
        }
        int next = 0;
        return build(preorder, next, position, 0, n);
    }
};`,
    neetcode: {
      file: "0105-construct-binary-tree-from-preorder-and-inorder-traversal.cpp",
      name: "Recursive splits with linear scans",
      time: "O(n²)",
      space: "O(h)",
      comparison: "NeetCode scans inorder from the beginning for each split, using only the stack of height h but taking quadratic time. The primary indexes positions once for linear average time.",
      code: `class Solution {
public:
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        int index = 0;
        return build(preorder, inorder, index, 0, ssize(inorder) - 1);
    }
private:
    TreeNode* build(vector<int>& preorder, vector<int>& inorder, int& index, int i, int j) {
        if (i > j) {
            return nullptr;
        }

        TreeNode* root = new TreeNode(preorder[index]);

        int split = 0;
        for (int pos = 0; pos < ssize(inorder); ++pos) {
            if (preorder[index] == inorder[pos]) {
                split = pos;
                break;
            }
        }
        index++;

        root->left = build(preorder, inorder, index, i, split - 1);
        root->right = build(preorder, inorder, index, split + 1, j);

        return root;
    }
};`,
    },
  },
  "binary-tree-maximum-path-sum": {
    name: "Postorder path gains",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
    neetcode: {
      file: "0124-binary-tree-maximum-path-sum.cpp",
      name: "Postorder path gains",
      time: "O(n)",
      space: "O(h)",
      comparison: "Both discard negative child gains and return only one branch. NeetCode names the two-branch sum curPath; the primary compares it directly against the best sum.",
      code: `class Solution {
public:
    int maxPathSum(TreeNode* root) {
        int maxPath = INT_MIN;
        dfs(root, maxPath);
        return maxPath;
    }
private:
    int dfs(TreeNode* root, int& maxPath) {
        if (root == nullptr) {
            return 0;
        }

        int left = max(dfs(root->left, maxPath), 0);
        int right = max(dfs(root->right, maxPath), 0);

        int curPath = root->val + left + right;
        maxPath = max(maxPath, curPath);

        return root->val + max(left, right);
    }
};`,
    },
  },
  "serialize-and-deserialize-binary-tree": {
    name: "Preorder with null markers",
    pattern: "Tree DFS",
    sources: ["neetcode-best", "interview-consensus"],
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
        return std::move(out).str();
    }

    TreeNode* deserialize(string data) {
        istringstream in(std::move(data));
        return read(in);
    }
};`,
    neetcode: {
      file: "0297-serialize-and-deserialize-binary-tree.cpp",
      name: "Preorder with null markers",
      time: "O(n)",
      space: "O(n)",
      comparison: "Both encode preorder with missing children. The primary uses # and NeetCode uses N, so pair each encoder with its matching decoder.",
      code: `class Codec {
public:
    string serialize(TreeNode* root) {
        ostringstream out;
        encode(root, out);
        return out.str();
    }

    TreeNode* deserialize(string data) {
        istringstream in(data);
        return decode(in);
    }

private:
    void encode(TreeNode* root, ostringstream& out) {
        if (root == nullptr) {
            out << "N ";
            return;
        }

        out << root->val << " ";

        encode(root->left, out);
        encode(root->right, out);
    }

    TreeNode* decode(istringstream& in) {
        string value;
        if (!(in >> value) || value == "N") {
            return nullptr;
        }

        TreeNode* root = new TreeNode(stoi(value));

        root->left = decode(in);
        root->right = decode(in);

        return root;
    }
};`,
    },
  },
  "implement-trie-prefix-tree": {
    name: "Fixed-alphabet trie",
    pattern: "Trie",
    sources: ["interview-consensus", "neetcode-contrast"],
    approach: "Follow one edge per character, marking complete words to distinguish them from prefixes. Each operation visits at most L characters, and storage grows with the number P of distinct prefixes.",
    time: "O(L)",
    space: "O(P)",
    code: `class Trie {
    struct Branch {
        unique_ptr<Branch> children[26];
        bool terminal = false;
    };
    Branch root;

    const Branch* follow(string_view text) const {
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
    neetcode: {
      file: "0208-implement-trie-prefix-tree.cpp",
      name: "Fixed-alphabet trie",
      time: "O(L)",
      space: "O(P)",
      comparison: "Both use 26 child slots per node. NeetCode writes separate loops for words and prefixes, while the primary shares one traversal helper.",
      code: `class Trie {
    struct TrieNode {
        TrieNode* children[26]{};
        bool isWord = false;
    };
    deque<TrieNode> nodes;

public:
    Trie() {
        root = &nodes.emplace_back();
    }

    void insert(string word) {
        TrieNode* node = root;
        for (size_t i = 0; i < word.size(); i++) {
            int curr = word[i] - 'a';
            if (node->children[curr] == nullptr) {
                node->children[curr] = &nodes.emplace_back();
            }
            node = node->children[curr];
        }

        node->isWord = true;
    }

    bool search(string word) {
        TrieNode* node = root;
        for (size_t i = 0; i < word.size(); i++) {
            int curr = word[i] - 'a';
            if (node->children[curr] == nullptr) {
                return false;
            }
            node = node->children[curr];
        }

        return node->isWord;
    }

    bool startsWith(string prefix) {
        TrieNode* node = root;
        for (size_t i = 0; i < prefix.size(); i++) {
            int curr = prefix[i] - 'a';
            if (node->children[curr] == nullptr) {
                return false;
            }
            node = node->children[curr];
        }

        return true;
    }
private:
    TrieNode* root;
};`,
    },
  },
  "design-add-and-search-words-data-structure": {
    name: "Trie with wildcard DFS",
    pattern: "Trie",
    sources: ["neetcode-best", "interview-consensus"],
    approach: "Follow literal letters directly and try each existing child at a dot, stopping on the first match. Insertion is linear in length L; search can branch at d dots, with space for P stored prefixes and the recursion stack.",
    time: "O(L · 26^d)",
    space: "O(P + L)",
    code: `class WordDictionary {
    struct Branch {
        unique_ptr<Branch> children[26];
        bool terminal = false;
    };
    Branch root;

    bool matches(const Branch* node, string_view word) const {
        if (word.empty()) return node->terminal;
        char letter = word.front();
        word.remove_prefix(1);
        if (letter != '.') {
            const auto& child = node->children[letter - 'a'];
            return child && matches(child.get(), word);
        }
        for (const auto& child : node->children) {
            if (child && matches(child.get(), word)) return true;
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
        return matches(&root, word);
    }
};`,
    neetcode: {
      file: "0211-design-add-and-search-words-data-structure.cpp",
      name: "Trie with wildcard DFS",
      time: "O(L · 26^d)",
      space: "O(P + L)",
      comparison: "Both branch at dots. NeetCode calls the helper for every child and rejects null nodes on entry; the primary skips missing children before recursing.",
      code: `class WordDictionary {
    struct TrieNode {
        TrieNode* children[26]{};
        bool isWord = false;
    };
    deque<TrieNode> nodes;

public:
    WordDictionary() {
        root = &nodes.emplace_back();
    }

    void addWord(string word) {
        TrieNode* node = root;
        for (size_t i = 0; i < word.size(); i++) {
            int curr = word[i] - 'a';
            if (node->children[curr] == nullptr) {
                node->children[curr] = &nodes.emplace_back();
            }
            node = node->children[curr];
        }

        node->isWord = true;
    }

    bool search(string word) {
        TrieNode* node = root;
        return searchInNode(word, 0, node);
    }
private:
    TrieNode* root;

    bool searchInNode(const string& word, size_t i, TrieNode* node) {
        if (node == nullptr) {
            return false;
        }
        if (i == word.size()) {
            return node->isWord;
        }
        if (word[i] != '.') {
            return searchInNode(word, i + 1, node->children[word[i] - 'a']);
        }
        for (int j = 0; j < 26; j++) {
            if (searchInNode(word, i + 1, node->children[j])) {
                return true;
            }
        }
        return false;
    }
};`,
    },
  },
  "word-search-ii": {
    name: "Trie-guided backtracking",
    pattern: "Trie",
    sources: ["interview-consensus", "neetcode-contrast"],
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
        if (row < 0 || row >= ssize(board) ||
            col < 0 || col >= ssize(board[row])) return;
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
        for (int i = 0; i < ssize(words); ++i) {
            Branch* node = &root;
            for (char letter : words[i]) {
                auto& child = node->children[letter - 'a'];
                if (!child) child = make_unique<Branch>();
                node = child.get();
            }
            node->wordIndex = i;
        }

        vector<string> result;
        for (int row = 0; row < ssize(board); ++row) {
            for (int col = 0; col < ssize(board[row]); ++col) {
                explore(board, row, col, &root, words, result);
            }
        }
        return result;
    }
};`,
    neetcode: {
      file: "0212-word-search-ii.cpp",
      name: "Trie DFS with path strings",
      time: "O(S + B · L · 3^L)",
      space: "O(S + L²)",
      comparison: "Both prune paths with a trie. NeetCode copies the growing word at each recursive call, while the primary stores word indices and copies only completed matches.",
      code: `class Solution {
    struct TrieNode {
        TrieNode* children[26]{};
        bool isWord = false;
    };
    deque<TrieNode> nodes;

public:
    vector<string> findWords(vector<vector<char>>& board, vector<string>& words) {
        if (board.empty()) return {};
        nodes.clear();
        root = &nodes.emplace_back();
        for (size_t i = 0; i < words.size(); i++) {
            insert(words[i]);
        }

        int m = board.size();
        int n = board[0].size();

        TrieNode* node = root;
        vector<string> result;

        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                search(board, i, j, m, n, node, "", result);
            }
        }

        return result;
    }
private:
    TrieNode* root = nullptr;

    void insert(const string& word) {
        TrieNode* node = root;
        for (size_t i = 0; i < word.size(); i++) {
            int curr = word[i] - 'a';
            if (node->children[curr] == nullptr) {
                node->children[curr] = &nodes.emplace_back();
            }
            node = node->children[curr];
        }

        node->isWord = true;
    }

    void search(vector<vector<char>>& board, int i, int j, int m, int n,
                TrieNode* node, string word, vector<string>& result) {
        if (i < 0 || i >= m || j < 0 || j >= n || board[i][j] == '#') {
            return;
        }

        char c = board[i][j];

        node = node->children[c - 'a'];
        if (node == nullptr) {
            return;
        }

        word += board[i][j];
        if (node->isWord) {
            result.push_back(word);
            node->isWord = false;
        }

        board[i][j] = '#';

        search(board, i - 1, j, m, n, node, word, result);
        search(board, i + 1, j, m, n, node, word, result);
        search(board, i, j - 1, m, n, node, word, result);
        search(board, i, j + 1, m, n, node, word, result);

        board[i][j] = c;
    }
};`,
    },
  },
};

export default trees;
