/**
 * js/dsa.js
 * Custom Data Structures and Algorithms for Banana Store (COMP 006 / Elective FE1)
 *
 * Implemented Data Structures:
 *  1. ProductHashMap       - Chained Hash Table with polynomial rolling hash & dynamic rehashing (O(1) avg lookup)
 *  2. SearchTrie           - Prefix Tree for real-time product search & autocomplete (O(L) lookup)
 *  3. CategoryTree         - N-ary Tree with DFS traversal for hierarchical category filtering
 *  4. OrderQueue           - Linked-node FIFO Queue for standard order processing (O(1) enqueue/dequeue)
 *  5. ExpressOrderMinHeap  - Binary Min-Heap Priority Queue for express/priority order dispatch (O(log n))
 *
 * Implemented Algorithms:
 *  1. mergeSortProducts    - Stable O(n log n) Merge Sort with configurable comparators
 *  2. binarySearchByPrice  - O(log n) lower/upper bound Binary Search on price-sorted array
 *  3. validateOrderInput   - Deterministic validation rules for cart, stock, and checkout inputs
 */

(function (global) {
  'use strict';

  /**
   * Lightweight telemetry collector so the UI's "DSA Inspector" can display
   * real-time operations, comparisons, bucket hits, and Big-O execution notes.
   */
  class DSATelemetry {
    constructor(maxEntries = 30) {
      this.maxEntries = maxEntries;
      this.logs = [];
      this.listeners = [];
    }

    record(operation, structure, complexity, detail, durationMs) {
      const entry = {
        id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        timestamp: new Date().toLocaleTimeString(),
        operation,
        structure,
        complexity,
        detail,
        durationMs: typeof durationMs === 'number' ? Number(durationMs.toFixed(3)) : 0
      };
      this.logs.unshift(entry);
      if (this.logs.length > this.maxEntries) {
        this.logs.pop();
      }
      this.listeners.forEach((fn) => fn(this.logs, entry));
      return entry;
    }

    subscribe(fn) {
      this.listeners.push(fn);
    }

    clear() {
      this.logs = [];
      this.listeners.forEach((fn) => fn(this.logs, null));
    }
  }

  const telemetry = new DSATelemetry();

  /* ============================================================================
   * DATA STRUCTURE 1: Chained Hash Table (ProductHashMap)
   * Purpose: O(1) average-case lookup, insertion, update, and deletion by SKU/ID
   * Collision Resolution: Separate Chaining (array of bucket arrays) + Rehashing
   * ========================================================================== */
  class ProductHashMap {
    constructor(initialCapacity = 16) {
      this.capacity = initialCapacity;
      this.buckets = Array.from({ length: this.capacity }, () => []);
      this.size = 0;
      this.collisions = 0;
    }

    /**
     * Polynomial rolling hash function over string key.
     * Uses prime base 31 modulo current bucket capacity.
     */
    _hash(key) {
      const str = String(key);
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) % this.capacity;
      }
      return Math.abs(hash);
    }

    getLoadFactor() {
      return this.size / this.capacity;
    }

    _rehash() {
      const oldBuckets = this.buckets;
      this.capacity *= 2;
      this.buckets = Array.from({ length: this.capacity }, () => []);
      this.size = 0;
      this.collisions = 0;

      for (let i = 0; i < oldBuckets.length; i++) {
        for (let j = 0; j < oldBuckets[i].length; j++) {
          const [k, v] = oldBuckets[i][j];
          this.set(k, v, true);
        }
      }
    }

    set(key, value, silent = false) {
      const t0 = performance.now();
      const index = this._hash(key);
      const bucket = this.buckets[index];

      for (let i = 0; i < bucket.length; i++) {
        if (bucket[i][0] === key) {
          bucket[i][1] = value;
          if (!silent) {
            telemetry.record(
              'HashMap.set (Update)',
              'Chained Hash Table',
              'O(1) avg',
              `Updated key "${key}" in bucket #${index} (chain len: ${bucket.length})`,
              performance.now() - t0
            );
          }
          return;
        }
      }

      if (bucket.length > 0) {
        this.collisions++;
      }
      bucket.push([key, value]);
      this.size++;

      if (!silent) {
        telemetry.record(
          'HashMap.set (Insert)',
          'Chained Hash Table',
          'O(1) avg',
          `Inserted "${key}" at bucket #${index} | loadFactor=${this.getLoadFactor().toFixed(2)}`,
          performance.now() - t0
        );
      }

      if (this.getLoadFactor() > 0.75) {
        this._rehash();
      }
    }

    get(key, silent = false) {
      const t0 = performance.now();
      const index = this._hash(key);
      const bucket = this.buckets[index];
      let probes = 0;

      for (let i = 0; i < bucket.length; i++) {
        probes++;
        if (bucket[i][0] === key) {
          if (!silent) {
            telemetry.record(
              'HashMap.get',
              'Chained Hash Table',
              'O(1) avg',
              `Found "${key}" in bucket #${index} after ${probes} probe(s)`,
              performance.now() - t0
            );
          }
          return bucket[i][1];
        }
      }

      if (!silent) {
        telemetry.record(
          'HashMap.get (Miss)',
          'Chained Hash Table',
          'O(1) avg',
          `Key "${key}" not found in bucket #${index} (${probes} probe(s))`,
          performance.now() - t0
        );
      }
      return null;
    }

    delete(key) {
      const t0 = performance.now();
      const index = this._hash(key);
      const bucket = this.buckets[index];

      for (let i = 0; i < bucket.length; i++) {
        if (bucket[i][0] === key) {
          bucket.splice(i, 1);
          this.size--;
          telemetry.record(
            'HashMap.delete',
            'Chained Hash Table',
            'O(1) avg',
            `Removed "${key}" from bucket #${index}`,
            performance.now() - t0
          );
          return true;
        }
      }
      return false;
    }

    values() {
      const list = [];
      for (let i = 0; i < this.buckets.length; i++) {
        for (let j = 0; j < this.buckets[i].length; j++) {
          list.push(this.buckets[i][j][1]);
        }
      }
      return list;
    }

    getStats() {
      const nonEmpty = this.buckets.filter((b) => b.length > 0).length;
      const maxChain = this.buckets.reduce((max, b) => Math.max(max, b.length), 0);
      return {
        size: this.size,
        capacity: this.capacity,
        loadFactor: Number(this.getLoadFactor().toFixed(2)),
        collisions: this.collisions,
        nonEmptyBuckets: nonEmpty,
        maxChainLength: maxChain
      };
    }
  }

  /* ============================================================================
   * DATA STRUCTURE 2: Trie / Prefix Tree (SearchTrie)
   * Purpose: O(L) prefix autocomplete & keyword indexing (L = query length)
   * ========================================================================== */
  class TrieNode {
    constructor() {
      this.children = Object.create(null);
      this.productIds = new Set();
      this.isEnd = false;
    }
  }

  class SearchTrie {
    constructor() {
      this.root = new TrieNode();
      this.indexedTokens = 0;
    }

    insertWord(word, productId) {
      const clean = String(word).toLowerCase().trim();
      if (!clean) return;

      let node = this.root;
      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (!node.children[ch]) {
          node.children[ch] = new TrieNode();
        }
        node = node.children[ch];
        node.productIds.add(productId);
      }
      node.isEnd = true;
      this.indexedTokens++;
    }

    indexProduct(product) {
      const rawText = [
        product.name,
        product.series,
        product.category,
        product.chip,
        ...(product.colors || []),
        ...(product.tags || [])
      ].join(' ');

      const tokens = rawText.toLowerCase().split(/[\s\-_/]+/).filter(Boolean);
      for (let i = 0; i < tokens.length; i++) {
        this.insertWord(tokens[i], product.id);
      }
      // Also index full name so multi-word prefixes like "iphone 16" match directly
      this.insertWord(product.name, product.id);
    }

    searchPrefix(prefix, silent = false) {
      const t0 = performance.now();
      const clean = String(prefix).toLowerCase().trim();
      if (!clean) return [];

      let node = this.root;
      let steps = 0;
      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        steps++;
        if (!node.children[ch]) {
          if (!silent) {
            telemetry.record(
              'Trie.searchPrefix (Miss)',
              'Prefix Tree (Trie)',
              'O(L)',
              `Prefix "${clean}" halted at char #${steps}`,
              performance.now() - t0
            );
          }
          return [];
        }
        node = node.children[ch];
      }

      const matches = Array.from(node.productIds);
      if (!silent) {
        telemetry.record(
          'Trie.searchPrefix',
          'Prefix Tree (Trie)',
          'O(L)',
          `Prefix "${clean}" traversed ${steps} node(s) -> ${matches.length} product ID(s)`,
          performance.now() - t0
        );
      }
      return matches;
    }

    /**
     * Multi-token AND search: splits query into words, intersects matching product IDs.
     */
    searchQuery(query, silent = false) {
      const tokens = String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
      if (tokens.length === 0) return null;

      let resultSet = null;
      for (let i = 0; i < tokens.length; i++) {
        const ids = new Set(this.searchPrefix(tokens[i], silent || i > 0));
        if (resultSet === null) {
          resultSet = ids;
        } else {
          for (const id of resultSet) {
            if (!ids.has(id)) {
              resultSet.delete(id);
            }
          }
        }
      }
      return resultSet ? Array.from(resultSet) : [];
    }

    rebuild(products) {
      this.root = new TrieNode();
      this.indexedTokens = 0;
      for (let i = 0; i < products.length; i++) {
        this.indexProduct(products[i]);
      }
    }
  }

  /* ============================================================================
   * DATA STRUCTURE 3: Category Tree (CategoryTree)
   * Purpose: Hierarchical product taxonomy traversed via Depth-First Search (DFS)
   * ========================================================================== */
  class CategoryNode {
    constructor(id, label, children = []) {
      this.id = id;
      this.label = label;
      this.children = children;
    }
  }

  class CategoryTree {
    constructor(rootNode) {
      this.root = rootNode;
    }

    /**
     * Finds a category node by id and collects all descendant category IDs via DFS.
     * Complexity: O(V + E) where V = category nodes.
     */
    getDescendantIds(categoryId) {
      const target = this._findNode(this.root, categoryId);
      if (!target) return [];
      const ids = [];
      const dfs = (node) => {
        ids.push(node.id);
        for (let i = 0; i < node.children.length; i++) {
          dfs(node.children[i]);
        }
      };
      dfs(target);
      return ids;
    }

    _findNode(node, id) {
      if (!node) return null;
      if (node.id === id) return node;
      for (let i = 0; i < node.children.length; i++) {
        const found = this._findNode(node.children[i], id);
        if (found) return found;
      }
      return null;
    }

    flatten() {
      const result = [];
      const dfs = (node, depth) => {
        result.push({ id: node.id, label: node.label, depth });
        for (let i = 0; i < node.children.length; i++) {
          dfs(node.children[i], depth + 1);
        }
      };
      dfs(this.root, 0);
      return result;
    }
  }

  /* ============================================================================
   * DATA STRUCTURE 4: Linked FIFO Queue (OrderQueue)
   * Purpose: Standard order intake & fair First-In, First-Out fulfillment (O(1))
   * ========================================================================== */
  class QueueNode {
    constructor(order) {
      this.order = order;
      this.next = null;
    }
  }

  class OrderQueue {
    constructor() {
      this.head = null;
      this.tail = null;
      this.length = 0;
    }

    enqueue(order, silent = false) {
      const t0 = performance.now();
      const node = new QueueNode(order);
      if (!this.tail) {
        this.head = node;
        this.tail = node;
      } else {
        this.tail.next = node;
        this.tail = node;
      }
      this.length++;
      if (!silent) {
        telemetry.record(
          'OrderQueue.enqueue',
          'Linked FIFO Queue',
          'O(1)',
          `Enqueued standard order ${order.orderId} (queue len: ${this.length})`,
          performance.now() - t0
        );
      }
    }

    dequeue() {
      const t0 = performance.now();
      if (!this.head) return null;
      const removed = this.head.order;
      this.head = this.head.next;
      if (!this.head) {
        this.tail = null;
      }
      this.length--;
      telemetry.record(
        'OrderQueue.dequeue',
        'Linked FIFO Queue',
        'O(1)',
        `Dequeued standard order ${removed.orderId} (remaining: ${this.length})`,
        performance.now() - t0
      );
      return removed;
    }

    peek() {
      return this.head ? this.head.order : null;
    }

    toArray() {
      const out = [];
      let curr = this.head;
      while (curr) {
        out.push(curr.order);
        curr = curr.next;
      }
      return out;
    }
  }

  /* ============================================================================
   * DATA STRUCTURE 5: Binary Min-Heap Priority Queue (ExpressOrderMinHeap)
   * Purpose: Prioritizes Express/Same-Day orders ahead of lower-urgency items (O(log n))
   * Priority key: smaller numeric priorityRank = higher urgency (1 = Express VIP, 2 = Express, 3 = Standard)
   * Tie-breaker: earlier createdAtMs timestamp
   * ========================================================================== */
  class ExpressOrderMinHeap {
    constructor() {
      this.heap = [];
    }

    get size() {
      return this.heap.length;
    }

    _compare(a, b) {
      if (a.priorityRank !== b.priorityRank) {
        return a.priorityRank - b.priorityRank;
      }
      return a.createdAtMs - b.createdAtMs;
    }

    _swap(i, j) {
      const tmp = this.heap[i];
      this.heap[i] = this.heap[j];
      this.heap[j] = tmp;
    }

    insert(order, silent = false) {
      const t0 = performance.now();
      this.heap.push(order);
      this._bubbleUp(this.heap.length - 1);
      if (!silent) {
        telemetry.record(
          'MinHeap.insert',
          'Min-Heap Priority Queue',
          'O(log n)',
          `Scheduled ${order.orderId} (rank=${order.priorityRank}) | heap size=${this.heap.length}`,
          performance.now() - t0
        );
      }
    }

    _bubbleUp(idx) {
      while (idx > 0) {
        const parent = Math.floor((idx - 1) / 2);
        if (this._compare(this.heap[idx], this.heap[parent]) < 0) {
          this._swap(idx, parent);
          idx = parent;
        } else {
          break;
        }
      }
    }

    extractMin() {
      const t0 = performance.now();
      if (this.heap.length === 0) return null;
      const min = this.heap[0];
      const last = this.heap.pop();
      if (this.heap.length > 0) {
        this.heap[0] = last;
        this._sinkDown(0);
      }
      telemetry.record(
        'MinHeap.extractMin',
        'Min-Heap Priority Queue',
        'O(log n)',
        `Dispatched top-priority order ${min.orderId} (rank=${min.priorityRank})`,
        performance.now() - t0
      );
      return min;
    }

    _sinkDown(idx) {
      const n = this.heap.length;
      while (true) {
        let smallest = idx;
        const left = 2 * idx + 1;
        const right = 2 * idx + 2;

        if (left < n && this._compare(this.heap[left], this.heap[smallest]) < 0) {
          smallest = left;
        }
        if (right < n && this._compare(this.heap[right], this.heap[smallest]) < 0) {
          smallest = right;
        }
        if (smallest !== idx) {
          this._swap(idx, smallest);
          idx = smallest;
        } else {
          break;
        }
      }
    }

    peek() {
      return this.heap.length > 0 ? this.heap[0] : null;
    }

    toSortedArray() {
      const clone = new ExpressOrderMinHeap();
      clone.heap = this.heap.slice();
      const sorted = [];
      while (clone.size > 0) {
        const min = clone.heap[0];
        const last = clone.heap.pop();
        if (clone.heap.length > 0) {
          clone.heap[0] = last;
          clone._sinkDown(0);
        }
        sorted.push(min);
      }
      return sorted;
    }
  }

  /* ============================================================================
   * ALGORITHM 1: Stable Merge Sort (mergeSortProducts)
   * Purpose: Guaranteed O(n log n) sorting of catalog items without mutating source
   * ========================================================================== */
  function mergeSortProducts(items, comparator, silent = false) {
    const t0 = performance.now();
    let comparisons = 0;

    function merge(left, right) {
      const merged = [];
      let i = 0;
      let j = 0;
      while (i < left.length && j < right.length) {
        comparisons++;
        if (comparator(left[i], right[j]) <= 0) {
          merged.push(left[i]);
          i++;
        } else {
          merged.push(right[j]);
          j++;
        }
      }
      while (i < left.length) {
        merged.push(left[i]);
        i++;
      }
      while (j < right.length) {
        merged.push(right[j]);
        j++;
      }
      return merged;
    }

    function divide(arr) {
      if (arr.length <= 1) return arr;
      const mid = Math.floor(arr.length / 2);
      const left = divide(arr.slice(0, mid));
      const right = divide(arr.slice(mid));
      return merge(left, right);
    }

    const sorted = divide(items);
    if (!silent) {
      telemetry.record(
        'MergeSort',
        'Divide-and-Conquer Array',
        'O(n log n)',
        `Sorted ${items.length} products in ${comparisons} comparisons`,
        performance.now() - t0
      );
    }
    return { sorted, comparisons };
  }

  /* ============================================================================
   * ALGORITHM 2: Binary Search Price-Range Filter (binarySearchByPriceRange)
   * Purpose: O(log n) lower & upper bound search on a price-sorted array
   * ========================================================================== */
  function binarySearchLowerBound(sortedByPriceAsc, minPrice) {
    let low = 0;
    let high = sortedByPriceAsc.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (sortedByPriceAsc[mid].price < minPrice) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return low;
  }

  function binarySearchUpperBound(sortedByPriceAsc, maxPrice) {
    let low = 0;
    let high = sortedByPriceAsc.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (sortedByPriceAsc[mid].price <= maxPrice) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return high;
  }

  function filterByPriceBinarySearch(products, minPrice, maxPrice, silent = false) {
    const t0 = performance.now();
    const min = Number.isFinite(minPrice) && minPrice >= 0 ? minPrice : 0;
    const max = Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : Infinity;
    if (min > max) return [];

    const { sorted } = mergeSortProducts(products, (a, b) => a.price - b.price, true);
    const startIdx = binarySearchLowerBound(sorted, min);
    const endIdx = binarySearchUpperBound(sorted, max);
    const result = sorted.slice(startIdx, endIdx);

    if (!silent) {
      telemetry.record(
        'BinarySearch.priceRange',
        'Sorted Array',
        'O(log n) bounds',
        `Range [₱${min.toLocaleString()} - ${max === Infinity ? '∞' : '₱' + max.toLocaleString()}] -> slice [${startIdx}..${endIdx}) (${result.length} items)`,
        performance.now() - t0
      );
    }
    return result;
  }

  /* ============================================================================
   * ALGORITHM 3: Input & Business-Rule Validation (validateCheckoutInput)
   * Purpose: Prevents invalid/boundary/error states before mutating inventory
   * ========================================================================== */
  function validateCheckoutInput(payload, productMap, cartItems) {
    const errors = [];

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      errors.push('Your cart is empty. Add at least one Banana device or accessory.');
    }

    const fullName = String(payload.fullName || '').trim();
    if (fullName.length < 2) {
      errors.push('Full name must be at least 2 characters.');
    }

    const email = String(payload.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('Please enter a valid email address.');
    }

    const phone = String(payload.phone || '').trim();
    if (!/^(09|\+639)\d{9}$/.test(phone.replace(/[\s-]/g, ''))) {
      errors.push('Enter a valid PH mobile number (e.g., 09171234567).');
    }

    const address = String(payload.address || '').trim();
    if (address.length < 10) {
      errors.push('Delivery address must be at least 10 characters.');
    }

    const allowedPayments = ['gcash-sim', 'maya-sim', 'cod-sim', 'card-sim'];
    if (!allowedPayments.includes(payload.paymentMethod)) {
      errors.push('Select a valid simulated payment method.');
    }

    // O(1) HashMap stock verification per cart item
    if (Array.isArray(cartItems)) {
      for (let i = 0; i < cartItems.length; i++) {
        const item = cartItems[i];
        const product = productMap.get(item.productId, true);
        if (!product) {
          errors.push(`Product "${item.productId}" is no longer available.`);
        } else if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
          errors.push(`Invalid quantity for ${product.name}.`);
        } else if (item.quantity > product.stock) {
          errors.push(`Insufficient stock for ${product.name} (requested ${item.quantity}, available ${product.stock}).`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  function validateProductInput(product) {
    const errors = [];
    if (!product.name || String(product.name).trim().length < 2) {
      errors.push('Product name must be at least 2 characters.');
    }
    const price = Number(product.price);
    if (!Number.isFinite(price) || price <= 0 || price > 1000000) {
      errors.push('Price must be between ₱1 and ₱1,000,000.');
    }
    const stock = Number(product.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
      errors.push('Stock must be a whole number between 0 and 10,000.');
    }
    if (!product.category) {
      errors.push('Category is required.');
    }
    return { valid: errors.length === 0, errors };
  }

  const exportsObj = {
    telemetry,
    ProductHashMap,
    SearchTrie,
    CategoryNode,
    CategoryTree,
    OrderQueue,
    ExpressOrderMinHeap,
    mergeSortProducts,
    binarySearchLowerBound,
    binarySearchUpperBound,
    filterByPriceBinarySearch,
    validateCheckoutInput,
    validateProductInput
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    global.BananaDSA = exportsObj;
  }
})(typeof window !== 'undefined' ? window : globalThis);
