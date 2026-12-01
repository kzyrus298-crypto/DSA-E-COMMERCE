/**
 * js/data.js
 * Synthetic sample catalog, category taxonomy, sample orders, promo codes,
 * and DSA rubric reference data (pseudocode, Big-O, trade-offs) for Banana Store.
 */

(function (global) {
  'use strict';

  const CATEGORY_TREE_DATA = {
    id: 'all',
    label: 'All Banana Devices',
    children: [
      {
        id: 'smartphones',
        label: 'Smartphones',
        children: [
          { id: 'banana-16', label: 'Banana 16 Series', children: [] },
          { id: 'banana-15', label: 'Banana 15 Series', children: [] },
          { id: 'classic-retro', label: 'Classic Retro', children: [] }
        ]
      },
      {
        id: 'accessories',
        label: 'Accessories',
        children: [
          { id: 'audio-power', label: 'Power & Audio', children: [] }
        ]
      }
    ]
  };

  const HERO_SLIDES = [
    {
      image: 'IMAGES/slide1.png',
      eyebrow: 'NEW ARRIVAL • BANANA STORE',
      title: 'iPhone 15 — Blossom Pink Edition',
      subtitle: '48MP Main Camera • A16 Bionic Chip • Super Retina XDR Display • USB-C.',
      ctaText: 'Shop Banana 15 Series',
      targetProductId: 'BN-15-PNK'
    },
    {
      image: 'IMAGES/slide2.png',
      eyebrow: 'THINK DIFFERENT • BUILT FOR WHAT\'S NEXT',
      title: 'Crafted in 5 Signature Finishes',
      subtitle: 'Aerospace-grade aluminum, Super Retina XDR display, and same-day express delivery.',
      ctaText: 'Explore All Phones',
      targetCategory: 'smartphones'
    },
    {
      image: 'IMAGES/slide3.png',
      eyebrow: 'FLAGSHIP PERFORMANCE',
      title: 'Midnight Black & Banana 16 Lineup',
      subtitle: 'Upgrade today with GCash, Maya, or Express Same-Day Delivery.',
      ctaText: 'Shop Banana 16 Series',
      targetProductId: 'BN-16-BLK'
    }
  ];

  const INITIAL_PRODUCTS = [
    {
      id: 'BN-16-BLU',
      name: 'Banana iPhone 16 — Cobalt Blue',
      series: 'Banana 16 Series',
      category: 'banana-16',
      price: 59990,
      originalPrice: 64990,
      stock: 14,
      rating: 4.9,
      reviewsCount: 128,
      chip: 'A18 Bionic Chip',
      camera: '48MP Fusion Dual Camera',
      display: '6.1" Super Retina XDR OLED',
      port: 'USB-C Fast Charge',
      colors: ['Cobalt Blue', 'Midnight Black', 'Crimson Red'],
      storages: ['128GB', '256GB', '512GB'],
      image: 'IMAGES/bluenga.png',
      gallery: ['IMAGES/bluenga.png', 'IMAGES/IPHONE16.png'],
      tags: ['flagship', 'iphone', '16', 'blue', 'cobalt', 'a18', '5g', 'new'],
      badge: 'Best Seller',
      description: 'Precision aerospace-grade aluminum in Cobalt Blue with vertical dual-camera layout, A18 neural engine, and all-day battery life.'
    },
    {
      id: 'BN-16-BLK',
      name: 'Banana iPhone 16 — Midnight Black',
      series: 'Banana 16 Series',
      category: 'banana-16',
      price: 59990,
      originalPrice: 62990,
      stock: 19,
      rating: 4.9,
      reviewsCount: 214,
      chip: 'A18 Bionic Chip',
      camera: '48MP Fusion Dual Camera',
      display: '6.1" Super Retina XDR OLED',
      port: 'USB-C Fast Charge',
      colors: ['Midnight Black', 'Cobalt Blue', 'Crimson Red'],
      storages: ['128GB', '256GB', '512GB'],
      image: 'IMAGES/blacknga.png',
      gallery: ['IMAGES/blacknga.png', 'IMAGES/slide3.png'],
      tags: ['flagship', 'iphone', '16', 'black', 'midnight', 'dark', 'a18'],
      badge: 'Flagship',
      description: 'Stealth matte Midnight Black finish powered by the A18 Bionic architecture for pro-grade mobile photography and gaming.'
    },
    {
      id: 'BN-16-RED',
      name: 'Banana iPhone 16 — Crimson Red',
      series: 'Banana 16 Series',
      category: 'banana-16',
      price: 61990,
      originalPrice: 65990,
      stock: 7,
      rating: 4.8,
      reviewsCount: 86,
      chip: 'A18 Bionic Chip',
      camera: '48MP Fusion Dual Camera',
      display: '6.1" Super Retina XDR OLED',
      port: 'USB-C Fast Charge',
      colors: ['Crimson Red', 'Midnight Black', 'Cobalt Blue'],
      storages: ['128GB', '256GB', '512GB'],
      image: 'IMAGES/rednga.png',
      gallery: ['IMAGES/rednga.png'],
      tags: ['flagship', 'iphone', '16', 'red', 'crimson', 'limited', 'a18'],
      badge: 'Limited Drop',
      description: 'Special Product Crimson edition with vibrant color-infused back glass and signature Banana emblem.'
    },
    {
      id: 'BN-15-PNK',
      name: 'Banana iPhone 15 — Blossom Pink',
      series: 'Banana 15 Series',
      category: 'banana-15',
      price: 49990,
      originalPrice: 54990,
      stock: 18,
      rating: 4.9,
      reviewsCount: 309,
      chip: 'A16 Bionic Chip',
      camera: '48MP Main Camera',
      display: '6.1" Super Retina XDR',
      port: 'USB-C',
      colors: ['Blossom Pink', 'Sunset Orange', 'Starlight White'],
      storages: ['128GB', '256GB', '512GB'],
      image: 'IMAGES/pinknga.png',
      gallery: ['IMAGES/pinknga.png', 'IMAGES/slide1.png', 'IMAGES/slide2.png'],
      tags: ['iphone', '15', 'pink', 'blossom', 'a16', 'dynamic island'],
      badge: 'Top Rated',
      description: 'New camera, new possibilities. Dynamic Island, 48MP main sensor, and color-infused Blossom Pink matte glass.'
    },
    {
      id: 'BN-15-ORG',
      name: 'Banana iPhone 15 — Sunset Orange',
      series: 'Banana 15 Series',
      category: 'banana-15',
      price: 48990,
      originalPrice: 52990,
      stock: 11,
      rating: 4.7,
      reviewsCount: 94,
      chip: 'A16 Bionic Chip',
      camera: '48MP Main Camera',
      display: '6.1" Super Retina XDR',
      port: 'USB-C',
      colors: ['Sunset Orange', 'Blossom Pink', 'Starlight White'],
      storages: ['128GB', '256GB'],
      image: 'IMAGES/orangenga.png',
      gallery: ['IMAGES/orangenga.png'],
      tags: ['iphone', '15', 'orange', 'sunset', 'a16', 'vibrant'],
      badge: 'Promo',
      description: 'Bold Sunset Orange colorway designed for creators who want standout hardware with A16 Bionic efficiency.'
    },
    {
      id: 'BN-15-WHT',
      name: 'Banana iPhone 15 — Starlight White',
      series: 'Banana 15 Series',
      category: 'banana-15',
      price: 47990,
      originalPrice: 52990,
      stock: 22,
      rating: 4.8,
      reviewsCount: 165,
      chip: 'A16 Bionic Chip',
      camera: '48MP Main Camera',
      display: '6.1" Super Retina XDR',
      port: 'USB-C',
      colors: ['Starlight White', 'Blossom Pink', 'Sunset Orange'],
      storages: ['128GB', '256GB', '512GB'],
      image: 'IMAGES/whitenga.png',
      gallery: ['IMAGES/whitenga.png'],
      tags: ['iphone', '15', 'white', 'starlight', 'silver', 'clean'],
      badge: 'Value Pick',
      description: 'Clean, minimalist Starlight White glass chassis paired with Super Retina XDR brightness up to 2000 nits.'
    },
    {
      id: 'BN-CL-RET',
      name: 'Banana Classic 4S Heritage Edition',
      series: 'Classic Retro',
      category: 'classic-retro',
      price: 18990,
      originalPrice: 22990,
      stock: 5,
      rating: 4.6,
      reviewsCount: 52,
      chip: 'Banana Classic Core',
      camera: '12MP Retro Optics',
      display: '5.8" Retina Heritage Display',
      port: 'USB-C Retro Dock',
      colors: ['Obsidian Glass'],
      storages: ['64GB', '128GB'],
      image: 'IMAGES/backnga.png',
      gallery: ['IMAGES/backnga.png', 'IMAGES/front.png'],
      tags: ['classic', 'retro', 'vintage', '4s', 'collector', 'budget'],
      badge: 'Collector',
      description: 'Nostalgic stainless-steel band and glossy obsidian back glass with the iconic Banana crest for collectors and minimalists.'
    },
    {
      id: 'BN-15-PRO-BUNDLE',
      name: 'Banana 15 Duo Creator Pack (Pink + White)',
      series: 'Banana 15 Series',
      category: 'banana-15',
      price: 92990,
      originalPrice: 99990,
      stock: 4,
      rating: 5.0,
      reviewsCount: 27,
      chip: 'Dual A16 Bionic',
      camera: '48MP Main Cameras',
      display: 'Dual 6.1" Super Retina XDR',
      port: 'USB-C Dual Kit',
      colors: ['Blossom Pink + Starlight White'],
      storages: ['256GB Pair'],
      image: 'IMAGES/slide1.png',
      gallery: ['IMAGES/slide1.png', 'IMAGES/pinknga.png', 'IMAGES/whitenga.png'],
      tags: ['bundle', 'couple', 'duo', 'iphone', '15', 'creator'],
      badge: 'Bundle Save ₱7K',
      description: 'Two unlocked Banana iPhone 15 units bundled for couples, content studios, or small-business teams.'
    },
    {
      id: 'BN-PWR-KIT',
      name: 'Banana 35W Dual USB-C MagCharge Kit',
      series: 'Power & Audio',
      category: 'audio-power',
      price: 2490,
      originalPrice: 2990,
      stock: 35,
      rating: 4.7,
      reviewsCount: 198,
      chip: 'GaN Smart Power IC',
      camera: 'Safe Thermal Control',
      display: 'LED Charge Indicator',
      port: 'Dual USB-C PD 35W',
      colors: ['Banana Gold', 'Starlight White'],
      storages: ['2m Braided Cable'],
      image: 'IMAGES/front.png',
      gallery: ['IMAGES/front.png'],
      tags: ['charger', 'usb-c', 'power', 'accessory', 'cable', 'fast charge'],
      badge: 'Essential',
      description: 'Compact GaN fast-charging adapter engineered for Banana iPhone 15 and 16 models—charges 0 to 50% in 27 minutes.'
    }
  ];

  const PROMO_CODES = {
    BANANA10: { type: 'percent', value: 0.10, minSubtotal: 10000, label: '10% Off (Min. ₱10,000)' },
    STUDENT500: { type: 'flat', value: 500, minSubtotal: 2000, label: '₱500 Student Discount' },
    DSA2026: { type: 'percent', value: 0.15, minSubtotal: 30000, label: '15% Flagship Promo' }
  };

  const INITIAL_ORDERS = [
    {
      orderId: 'BN-2026-1001',
      customerName: 'Maria Clara Santos',
      email: 'maria.santos@example.com',
      phone: '09171234567',
      address: '142 Katipunan Ave, Quezon City, Metro Manila',
      deliveryTier: 'express',
      priorityRank: 1,
      paymentMethod: 'gcash-sim',
      items: [
        { productId: 'BN-16-BLU', name: 'Banana iPhone 16 — Cobalt Blue', variant: '256GB', price: 59990, quantity: 1 }
      ],
      subtotal: 59990,
      discount: 0,
      shippingFee: 250,
      total: 60240,
      status: 'Queued (Express)',
      createdAtMs: Date.now() - 1000 * 60 * 42,
      createdAt: new Date(Date.now() - 1000 * 60 * 42).toLocaleString()
    },
    {
      orderId: 'BN-2026-1002',
      customerName: 'Juan Dela Cruz',
      email: 'juan.dc@example.com',
      phone: '09189876543',
      address: '88 Taft Ave, Malate, Manila',
      deliveryTier: 'standard',
      priorityRank: 3,
      paymentMethod: 'cod-sim',
      items: [
        { productId: 'BN-15-PNK', name: 'Banana iPhone 15 — Blossom Pink', variant: '128GB', price: 49990, quantity: 1 }
      ],
      subtotal: 49990,
      discount: 500,
      shippingFee: 0,
      total: 49490,
      status: 'Queued (Standard)',
      createdAtMs: Date.now() - 1000 * 60 * 28,
      createdAt: new Date(Date.now() - 1000 * 60 * 28).toLocaleString()
    },
    {
      orderId: 'BN-2026-1003',
      customerName: 'Alyssa Reyes',
      email: 'alyssa.r@example.com',
      phone: '09954443322',
      address: '21 Ayala Triangle, Makati City',
      deliveryTier: 'express',
      priorityRank: 1,
      paymentMethod: 'maya-sim',
      items: [
        { productId: 'BN-16-BLK', name: 'Banana iPhone 16 — Midnight Black', variant: '512GB', price: 59990, quantity: 1 }
      ],
      subtotal: 59990,
      discount: 5999,
      shippingFee: 250,
      total: 54241,
      status: 'Processing',
      createdAtMs: Date.now() - 1000 * 60 * 15,
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toLocaleString()
    }
  ];

  const DSA_DOCS = {
    complexityRows: [
      {
        component: 'ProductHashMap (Chained Hash Table)',
        operation: 'get(sku) / set(sku, item) / delete(sku)',
        timeAvg: 'O(1)',
        timeWorst: 'O(n) (hash collision)',
        space: 'O(n)',
        role: 'Instant SKU lookup for product modal, cart stock check, and admin CRUD'
      },
      {
        component: 'SearchTrie (Prefix Tree)',
        operation: 'insertWord(token) / searchPrefix(query)',
        timeAvg: 'O(L) where L = query length',
        timeWorst: 'O(L + k) (k = matches)',
        space: 'O(W * L_avg)',
        role: 'Real-time storefront search bar & multi-word prefix matching'
      },
      {
        component: 'mergeSortProducts (Merge Sort)',
        operation: 'divide() + merge() catalog sorting',
        timeAvg: 'O(n log n)',
        timeWorst: 'O(n log n)',
        space: 'O(n)',
        role: 'Stable price, rating, stock, and alphabetical catalog sorting'
      },
      {
        component: 'Binary Search Price Filter',
        operation: 'lowerBound(min) + upperBound(max)',
        timeAvg: 'O(log n)',
        timeWorst: 'O(log n)',
        space: 'O(1) aux',
        role: 'Slices exact min-max ₱ price window after price ordering'
      },
      {
        component: 'OrderQueue (Linked FIFO Queue)',
        operation: 'enqueue(order) / dequeue()',
        timeAvg: 'O(1)',
        timeWorst: 'O(1)',
        space: 'O(m) (m = queued orders)',
        role: 'Fair First-In, First-Out standard delivery dispatch'
      },
      {
        component: 'ExpressOrderMinHeap (Min-Heap PQ)',
        operation: 'insert(order) / extractMin()',
        timeAvg: 'O(log m)',
        timeWorst: 'O(log m)',
        space: 'O(m)',
        role: 'Dispatches Express/Same-Day orders ahead of standard queue'
      }
    ],
    pseudocode: `ALGORITHM MergeSortProducts(A[0..n-1], comparator)
  IF n <= 1 THEN
    RETURN A
  END IF
  mid <- floor(n / 2)
  left  <- MergeSortProducts(A[0..mid-1], comparator)
  right <- MergeSortProducts(A[mid..n-1], comparator)
  RETURN Merge(left, right, comparator)

ALGORITHM Merge(L, R, comparator)
  result <- []
  i <- 0; j <- 0
  WHILE i < length(L) AND j < length(R) DO
    IF comparator(L[i], R[j]) <= 0 THEN
      APPEND L[i] TO result; i <- i + 1
    ELSE
      APPEND R[j] TO result; j <- j + 1
    END IF
  END WHILE
  APPEND remaining elements of L and R TO result
  RETURN result`,
    tradeoffs: [
      {
        title: 'Chained Hash Table vs. Linear Array Scan',
        summary: 'Checking stock and retrieving product details via an array scan takes O(n) per lookup. By maintaining ProductHashMap with polynomial rolling hashing and automatic rehashing at load factor > 0.75, cart validation and admin updates stay O(1) average time at the cost of O(n) extra pointer/bucket memory.'
      },
      {
        title: 'Merge Sort vs. Quick Sort for E-Commerce Catalogs',
        summary: 'While Quick Sort has O(n log n) average time and lower memory overhead, its worst-case is O(n^2) and it is unstable. Merge Sort guarantees O(n log n) worst-case performance and preserves relative order on tied prices (stability), trading O(n) auxiliary space for predictable UI responsiveness.'
      },
      {
        title: 'Trie Prefix Index vs. Repeated Substring Scan',
        summary: 'Scanning every product description with .includes() on every keystroke scales linearly with catalog size and description length. SearchTrie pre-indexes tokens so typing a prefix of length L traverses only L nodes (O(L)), trading upfront indexing memory for instant search feedback.'
      }
    ]
  };

  global.BananaData = {
    CATEGORY_TREE_DATA,
    HERO_SLIDES,
    INITIAL_PRODUCTS,
    PROMO_CODES,
    INITIAL_ORDERS,
    DSA_DOCS
  };
})(typeof window !== 'undefined' ? window : globalThis);
