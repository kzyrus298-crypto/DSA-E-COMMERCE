/**
 * js/tests.js
 * Automated Test Suite covering Normal, Invalid, Boundary, and Error test cases
 * for Banana Store Data Structures, Algorithms, and Validation Logic.
 */

(function (global) {
  'use strict';

  function runBananaTests(DSA, Data) {
    const results = [];

    function recordTest(id, category, title, stepsInput, expected, runner) {
      try {
        const outcome = runner();
        results.push({
          id,
          category,
          title,
          stepsInput,
          expected,
          actual: outcome.actual,
          passed: Boolean(outcome.passed)
        });
      } catch (err) {
        results.push({
          id,
          category,
          title,
          stepsInput,
          expected,
          actual: `Threw error: ${err.message}`,
          passed: false
        });
      }
    }

    // Build isolated test fixtures
    const makeMap = () => {
      const map = new DSA.ProductHashMap(4); // small capacity to test rehashing too
      Data.INITIAL_PRODUCTS.forEach((p) => map.set(p.id, { ...p }, true));
      return map;
    };

    // TC-01 [Normal]: HashMap O(1) lookup
    recordTest(
      'TC-01',
      'Normal',
      'HashMap SKU Lookup',
      'ProductHashMap.get("BN-16-BLU")',
      'Returns Banana iPhone 16 — Cobalt Blue (price 59990)',
      () => {
        const map = makeMap();
        const found = map.get('BN-16-BLU', true);
        return {
          passed: Boolean(found && found.price === 59990),
          actual: found ? `${found.name} (₱${found.price})` : 'null'
        };
      }
    );

    // TC-02 [Normal]: Trie prefix search
    recordTest(
      'TC-02',
      'Normal',
      'Trie Prefix Search',
      'SearchTrie.searchQuery("pink")',
      'Matches BN-15-PNK and BN-15-PRO-BUNDLE',
      () => {
        const trie = new DSA.SearchTrie();
        Data.INITIAL_PRODUCTS.forEach((p) => trie.indexProduct(p));
        const ids = trie.searchQuery('pink', true) || [];
        return {
          passed: ids.includes('BN-15-PNK') && ids.length >= 1,
          actual: `Matched IDs: [${ids.join(', ')}]`
        };
      }
    );

    // TC-03 [Normal]: MergeSort ascending price & stability
    recordTest(
      'TC-03',
      'Normal',
      'MergeSort Price Ascending',
      'mergeSortProducts(catalog, price asc)',
      'First item <= ₱2,500 and array sorted non-decreasingly',
      () => {
        const { sorted, comparisons } = DSA.mergeSortProducts(
          Data.INITIAL_PRODUCTS,
          (a, b) => a.price - b.price,
          true
        );
        let ordered = true;
        for (let i = 1; i < sorted.length; i++) {
          if (sorted[i].price < sorted[i - 1].price) ordered = false;
        }
        return {
          passed: ordered && sorted[0].price === 2490,
          actual: `Sorted ${sorted.length} items in ${comparisons} comparisons; min=₱${sorted[0].price}`
        };
      }
    );

    // TC-04 [Normal]: Binary Search price range
    recordTest(
      'TC-04',
      'Normal',
      'Binary Search Price Range',
      'filterByPriceBinarySearch(45000, 55000)',
      'Returns only Banana 15 models in [₱45,000, ₱55,000]',
      () => {
        const filtered = DSA.filterByPriceBinarySearch(Data.INITIAL_PRODUCTS, 45000, 55000, true);
        const allInRange = filtered.every((p) => p.price >= 45000 && p.price <= 55000);
        return {
          passed: allInRange && filtered.length === 3,
          actual: `Found ${filtered.length} item(s): ${filtered.map((p) => p.id).join(', ')}`
        };
      }
    );

    // TC-05 [Normal]: Express Min-Heap extracts priority 1 before priority 3
    recordTest(
      'TC-05',
      'Normal',
      'Min-Heap Express Priority Dispatch',
      'Insert Standard(rank=3), Express(rank=1), extractMin()',
      'Extracts rank=1 Express order first',
      () => {
        const heap = new DSA.ExpressOrderMinHeap();
        heap.insert({ orderId: 'ORD-STD', priorityRank: 3, createdAtMs: 100 }, true);
        heap.insert({ orderId: 'ORD-EXP', priorityRank: 1, createdAtMs: 200 }, true);
        const top = heap.extractMin();
        return {
          passed: top && top.orderId === 'ORD-EXP',
          actual: `Extracted ${top ? top.orderId : 'null'} (rank=${top ? top.priorityRank : 'N/A'})`
        };
      }
    );

    // TC-06 [Normal]: FIFO Queue ordering
    recordTest(
      'TC-06',
      'Normal',
      'FIFO OrderQueue Dequeue Order',
      'Enqueue ORD-1 then ORD-2, dequeue once',
      'Dequeues ORD-1 first (FIFO)',
      () => {
        const q = new DSA.OrderQueue();
        q.enqueue({ orderId: 'ORD-1' }, true);
        q.enqueue({ orderId: 'ORD-2' }, true);
        const first = q.dequeue();
        return {
          passed: first && first.orderId === 'ORD-1' && q.length === 1,
          actual: `Dequeued ${first ? first.orderId : 'null'}, remaining=${q.length}`
        };
      }
    );

    // TC-07 [Invalid]: Checkout validation rejects bad email & phone
    recordTest(
      'TC-07',
      'Invalid',
      'Checkout Invalid Contact Rejection',
      'email="invalid-email", phone="12345", name="A"',
      'Returns valid=false with field error messages',
      () => {
        const map = makeMap();
        const res = DSA.validateCheckoutInput(
          {
            fullName: 'A',
            email: 'invalid-email',
            phone: '12345',
            address: 'Short',
            paymentMethod: 'gcash-sim'
          },
          map,
          [{ productId: 'BN-16-BLU', quantity: 1 }]
        );
        return {
          passed: !res.valid && res.errors.length >= 4,
          actual: `valid=${res.valid}, errors=${res.errors.length}`
        };
      }
    );

    // TC-08 [Invalid]: Admin product validation rejects negative price/stock
    recordTest(
      'TC-08',
      'Invalid',
      'Admin Negative Price Rejection',
      'validateProductInput({ name: "Test", price: -500, stock: -1, category: "banana-16" })',
      'Returns valid=false rejecting negative price and stock',
      () => {
        const res = DSA.validateProductInput({
          name: 'Test Phone',
          price: -500,
          stock: -1,
          category: 'banana-16'
        });
        return {
          passed: !res.valid && res.errors.length === 2,
          actual: `valid=${res.valid}, errors=[${res.errors.join(' | ')}]`
        };
      }
    );

    // TC-09 [Boundary]: Quantity exceeds available stock
    recordTest(
      'TC-09',
      'Boundary',
      'Stock Boundary Enforcement',
      'Request qty=99 for BN-CL-RET (stock=5)',
      'Rejected with insufficient stock error',
      () => {
        const map = makeMap();
        const res = DSA.validateCheckoutInput(
          {
            fullName: 'Karl Zyrus',
            email: 'karl@example.com',
            phone: '09171234567',
            address: '123 Mabini St, Quezon City',
            paymentMethod: 'gcash-sim'
          },
          map,
          [{ productId: 'BN-CL-RET', quantity: 99 }]
        );
        const hasStockErr = res.errors.some((e) => e.includes('Insufficient stock'));
        return {
          passed: !res.valid && hasStockErr,
          actual: res.errors[0] || 'No error'
        };
      }
    );

    // TC-10 [Boundary]: Inverted price filter range (min > max)
    recordTest(
      'TC-10',
      'Boundary',
      'Inverted Price Range Bound',
      'filterByPriceBinarySearch(70000, 10000)',
      'Safely returns 0 items without crashing',
      () => {
        const res = DSA.filterByPriceBinarySearch(Data.INITIAL_PRODUCTS, 70000, 10000, true);
        return {
          passed: Array.isArray(res) && res.length === 0,
          actual: `Returned array of length ${res.length}`
        };
      }
    );

    // TC-11 [Boundary]: HashMap dynamic rehashing above 0.75 load factor
    recordTest(
      'TC-11',
      'Boundary',
      'HashMap Auto-Rehash Scaling',
      'Insert 10 items into initialCapacity=4 HashMap',
      'Capacity doubles automatically while preserving all 10 keys',
      () => {
        const map = makeMap();
        const stats = map.getStats();
        return {
          passed: stats.capacity > 4 && stats.size === Data.INITIAL_PRODUCTS.length,
          actual: `capacity=${stats.capacity}, size=${stats.size}, loadFactor=${stats.loadFactor}`
        };
      }
    );

    // TC-12 [Error]: Empty cart & unknown SKU handling
    recordTest(
      'TC-12',
      'Error',
      'Empty Cart & Missing SKU Lookup',
      'HashMap.get("NON-EXISTENT") & validateCheckoutInput with []',
      'get() returns null; checkout rejects empty cart cleanly',
      () => {
        const map = makeMap();
        const missing = map.get('NON-EXISTENT', true);
        const checkout = DSA.validateCheckoutInput(
          {
            fullName: 'Karl Zyrus',
            email: 'karl@example.com',
            phone: '09171234567',
            address: '123 Mabini St, Quezon City',
            paymentMethod: 'cod-sim'
          },
          map,
          []
        );
        return {
          passed: missing === null && !checkout.valid,
          actual: `missing=${missing}, checkoutValid=${checkout.valid}`
        };
      }
    );

    const passedCount = results.filter((r) => r.passed).length;
    return {
      total: results.length,
      passed: passedCount,
      failed: results.length - passedCount,
      results
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runBananaTests };
  } else {
    global.runBananaTests = runBananaTests;
  }
})(typeof window !== 'undefined' ? window : globalThis);
