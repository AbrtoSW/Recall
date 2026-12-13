const trees = {
  "reverse-linked-list": {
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
  },
  "merge-two-sorted-lists": {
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
  },
  "reorder-list": {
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
  },
  "remove-nth-node-from-end-of-list": {
    approach: "Keep two pointers n nodes apart starting from a dummy head. When the leader reaches the tail, the follower is immediately before the node to remove.",
    time: "O(n)",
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
  },
  "copy-list-with-random-pointer": {
    approach: "Insert each copy right after its original so every random target's copy is one step away. Set random links, then separate the lists and restore the original, using only constant space beyond the output.",
    time: "O(n)",
    space: "O(1)",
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
  "add-two-numbers": {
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
  },
  "linked-list-cycle": {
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
  },
  "find-the-duplicate-number": {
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
  },
  "lru-cache": {
    approach: "Map keys to iterators in a list ordered by recency, moving hits to the front without invalidating iterators. Evict from the back when capacity c is exceeded; each operation takes constant time on average.",
    time: "O(1)",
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
  },
  "merge-k-sorted-lists": {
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
  },
  "reverse-nodes-in-k-group": {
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
  },
  "invert-binary-tree": {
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
  },
  "maximum-depth-of-binary-tree": {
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
  },
  "diameter-of-binary-tree": {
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
  },
  "balanced-binary-tree": {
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
  },
  "same-tree": {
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
  },
  "subtree-of-another-tree": {
    approach: "Compare structure and values only at roots whose subtree size matches the target's. Equal-sized candidate subtrees cannot overlap, so all comparisons together take linear time across trees of sizes n and m and maximum height h.",
    time: "O(n + m)",
    space: "O(h)",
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
  "lowest-common-ancestor-of-a-binary-search-tree": {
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
  },
  "binary-tree-level-order-traversal": {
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
  },
  "binary-tree-right-side-view": {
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
  },
  "count-good-nodes-in-binary-tree": {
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
  },
  "validate-binary-search-tree": {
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
  },
  "kth-smallest-element-in-a-bst": {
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
  },
  "construct-binary-tree-from-preorder-and-inorder-traversal": {
    approach: "Take each subtree's root from the next preorder entry and split its inorder range at that value. A map of unique values to inorder positions gives constant-time splits on average.",
    time: "O(n)",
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
  },
  "binary-tree-maximum-path-sum": {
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
  },
  "serialize-and-deserialize-binary-tree": {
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
  },
  "implement-trie-prefix-tree": {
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
  },
  "design-add-and-search-words-data-structure": {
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
  },
  "word-search-ii": {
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
  },
};

export default trees;
