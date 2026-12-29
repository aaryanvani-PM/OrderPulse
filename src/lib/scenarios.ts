import type { ScenarioDefinition, ScenarioId } from "./types";

export const VALID_WMS_SKUS = new Set([
  "DM-BOXER-BLK-L",
  "DM-BOXER-BLK-M",
  "DM-BOXER-BLK-XL",
  "DM-TEE-NVY-M",
  "DM-TEE-NVY-L",
  "DM-TEE-NVY-XL",
  "DM-TRNK-GRY-M",
  "DM-TRNK-GRY-L",
  "DM-VEST-WHT-L",
]);

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: "wms-sku-mismatch",
    title: "Sale-Day WMS Sync Failure",
    shortTitle: "WMS Sync Failure",
    subtitle:
      "UPI payment captured, middleware rejects dispatch payload due to unmapped SKU variant suffix.",
    badgeLabel: "422 Unprocessable",
    expectedHttpCode: 422,
    severity: "P0 - Critical",
    failingStageId: "wms",
    failingOwner: "WMS Partner & Catalog Middleware Team",
    orderId: "ORD-2026-88412",
    customerName: "Rohan Sharma",
    city: "Bengaluru, KA",
    amountInr: 2298,
    estimatedAffectedOrders: 142,
    revenueAtRiskInr: 326316,
    baselineKpiImpact: {
      checkoutDropPct: 0.4,
      wmsDropPct: 6.8,
      ga4DropPct: 0.3,
    },
    defaultPayloads: {
      storefront: {
        cart_id: "CRT-992104",
        order_id: "ORD-2026-88412",
        channel: "web_headless_d2c",
        currency: "INR",
        subtotal: 2298,
        discount_code: "EOSS20",
        customer: {
          name: "Rohan Sharma",
          phone: "+91-98XXXXXX42",
          city: "Bengaluru",
          pincode: "560034",
        },
        items: [
          {
            sku_code: "DM-BOXER-BLK-LARGE",
            title: "Deo-Soft Microfiber Boxer — Black (Large)",
            qty: 2,
            unit_price: 1149,
          },
        ],
      },
      payment: {
        event: "payment.captured",
        gateway: "razorpay_upi",
        payload: {
          payment: {
            id: "pay_Q8xK2m9LnP3v7R",
            order_id: "ORD-2026-88412",
            amount: 229800,
            currency: "INR",
            method: "upi",
            vpa: "rohan.sharma@okicici",
            status: "captured",
            captured_at: "2026-12-29T19:14:22Z",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88412",
        warehouse_code: "BLR-WH-02",
        payment_status: "PAID_PREPAID",
        payment_ref: "pay_Q8xK2m9LnP3v7R",
        cod_amount: 0,
        currency: "INR",
        order_value: 2298,
        shipping_address: {
          city: "Bengaluru",
          state: "KA",
          pincode: "560034",
        },
        items: [
          {
            sku_code: "DM-BOXER-BLK-LARGE",
            qty: 2,
            bin_hint: "A-14-03",
          },
        ],
      },
      ga4: {
        client_id: "148293012.1735499612",
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88412",
          value: 2298,
          currency: "INR",
          payment_type: "UPI",
          items: [
            {
              item_id: "DM-BOXER-BLK-L",
              item_name: "Deo-Soft Microfiber Boxer",
              price: 1149,
              quantity: 2,
            },
          ],
        },
      },
    },
    expectedSchemas: {
      storefront: {
        order_id: "ORD-2026-88412",
        currency: "INR",
        subtotal: 2298,
        items: [{ sku_code: "DM-BOXER-BLK-L", qty: 2, unit_price: 1149 }],
      },
      payment: {
        event: "payment.captured",
        gateway: "razorpay_upi",
        headers: {
          "x-razorpay-signature": "<valid hmac-sha256 hex digest>",
        },
        payload: {
          payment: {
            order_id: "ORD-2026-88412",
            amount: 229800,
            currency: "INR",
            status: "captured",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88412",
        warehouse_code: "BLR-WH-02",
        payment_status: "PAID_PREPAID",
        payment_ref: "pay_Q8xK2m9LnP3v7R",
        cod_amount: 0,
        currency: "INR",
        order_value: 2298,
        shipping_address: {
          city: "Bengaluru",
          state: "KA",
          pincode: "560034",
        },
        items: [
          {
            sku_code: "DM-BOXER-BLK-L",
            qty: 2,
            bin_hint: "A-14-03",
          },
        ],
      },
      ga4: {
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88412",
          value: 2298,
          currency: "INR",
          payment_type: "UPI",
          items: [{ item_id: "DM-BOXER-BLK-L", price: 1149, quantity: 2 }],
        },
      },
    },
    suggestedFixes: {
      wms: {
        order_id: "ORD-2026-88412",
        warehouse_code: "BLR-WH-02",
        payment_status: "PAID_PREPAID",
        payment_ref: "pay_Q8xK2m9LnP3v7R",
        cod_amount: 0,
        currency: "INR",
        order_value: 2298,
        shipping_address: {
          city: "Bengaluru",
          state: "KA",
          pincode: "560034",
        },
        items: [
          {
            sku_code: "DM-BOXER-BLK-L",
            qty: 2,
            bin_hint: "A-14-03",
          },
        ],
      },
    },
    funnelHealthy: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Sale-day traffic landing on Boxer & Tee collection pages.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Healthy variant size selection across mobile web & iOS.",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "Prepaid UPI discount badge lifting checkout starts.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 2124,
        conversionFromPrevPct: 68.0,
        conversionFromTopPct: 7.48,
        status: "healthy",
        note: "100% of captured orders allocated in WMS & matched in GA4.",
      },
    ],
    funnelIncident: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Normal sale-day PDP traffic.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Large variant stored as -LARGE label in cart attribute.",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "UPI capture proceeds normally in Razorpay.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 1982,
        conversionFromPrevPct: 63.4,
        conversionFromTopPct: 6.98,
        status: "impacted",
        note: "142 paid orders captured in GA4/Payment but stuck in WMS dead-letter queue (422).",
      },
    ],
    sqlDiagnostics: {
      title: "Paid Orders Rejected by WMS Due to Unmapped SKU Codes",
      postgresQuery: `SELECT
  pw.order_id,
  pw.captured_at AT TIME ZONE 'Asia/Kolkata' AS captured_ist,
  pw.amount_paise / 100 AS amount_inr,
  pw.method AS payment_method,
  wo.submitted_sku,
  wo.http_status AS wms_http_status,
  ga.event_status AS ga4_status
FROM payment_webhooks pw
LEFT JOIN wms_orders wo
  ON pw.order_id = wo.order_id
LEFT JOIN ga4_events ga
  ON pw.order_id = ga.transaction_id
  AND ga.event_name = 'purchase'
WHERE pw.status = 'captured'
  AND (wo.http_status = 422 OR wo.order_id IS NULL)
  AND pw.captured_at >= NOW() - INTERVAL '6 hours'
ORDER BY pw.captured_at DESC
LIMIT 50;`,
      bigqueryQuery: `SELECT
  pw.order_id,
  DATETIME(pw.captured_at, 'Asia/Kolkata') AS captured_ist,
  DIV(pw.amount_paise, 100) AS amount_inr,
  pw.method AS payment_method,
  wo.submitted_sku,
  wo.http_status AS wms_http_status,
  ga.event_status AS ga4_status
FROM \`d2c_prod.payment_webhooks\` pw
LEFT JOIN \`d2c_prod.wms_orders\` wo
  USING (order_id)
LEFT JOIN \`d2c_prod.ga4_events\` ga
  ON pw.order_id = ga.transaction_id
  AND ga.event_name = 'purchase'
WHERE pw.status = 'captured'
  AND wo.http_status = 422
  AND pw.captured_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 6 HOUR)
ORDER BY pw.captured_at DESC
LIMIT 50;`,
      summaryNote:
        "142 prepaid orders (₹3,26,316) succeeded at Razorpay UPI but failed WMS allocation on unmapped size suffixes (-LARGE / -MEDIUM).",
      affectedOrders: [
        {
          orderId: "ORD-2026-88412",
          timestampIst: "30 Dec, 00:44 IST",
          skuCode: "DM-BOXER-BLK-LARGE",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 2298,
          wmsStatus: "REJECTED_422",
          ga4Status: "MATCHED",
          rootCauseTag: "SKU suffix mismatch",
        },
        {
          orderId: "ORD-2026-88409",
          timestampIst: "30 Dec, 00:41 IST",
          skuCode: "DM-BOXER-BLK-LARGE",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1149,
          wmsStatus: "REJECTED_422",
          ga4Status: "MATCHED",
          rootCauseTag: "SKU suffix mismatch",
        },
        {
          orderId: "ORD-2026-88403",
          timestampIst: "30 Dec, 00:38 IST",
          skuCode: "DM-TEE-NVY-LARGE",
          paymentStatus: "CAPTURED",
          paymentMethod: "Card",
          amountInr: 2998,
          wmsStatus: "REJECTED_422",
          ga4Status: "MATCHED",
          rootCauseTag: "SKU suffix mismatch",
        },
        {
          orderId: "ORD-2026-88397",
          timestampIst: "30 Dec, 00:33 IST",
          skuCode: "DM-TRNK-GRY-MEDIUM",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1798,
          wmsStatus: "REJECTED_422",
          ga4Status: "MATCHED",
          rootCauseTag: "SKU suffix mismatch",
        },
      ],
    },
  },
  {
    id: "ga4-schema-drop",
    title: "GA4 purchase Attribution Drop",
    shortTitle: "GA4 Schema Drop",
    subtitle:
      "Payment and WMS succeed, but dataLayer sends formatted INR string and drops transaction_id.",
    badgeLabel: "400 Schema Error",
    expectedHttpCode: 400,
    severity: "P1 - High",
    failingStageId: "ga4",
    failingOwner: "Storefront Agency & Analytics Engineering",
    orderId: "ORD-2026-88419",
    customerName: "Ananya Iyer",
    city: "Mumbai, MH",
    amountInr: 1499,
    estimatedAffectedOrders: 186,
    revenueAtRiskInr: 278814,
    baselineKpiImpact: {
      checkoutDropPct: 0.0,
      wmsDropPct: 0.0,
      ga4DropPct: 14.2,
    },
    defaultPayloads: {
      storefront: {
        cart_id: "CRT-992188",
        order_id: "ORD-2026-88419",
        channel: "web_headless_d2c",
        currency: "INR",
        subtotal: 1499,
        customer: {
          name: "Ananya Iyer",
          phone: "+91-99XXXXXX18",
          city: "Mumbai",
          pincode: "400050",
        },
        items: [
          {
            sku_code: "DM-TEE-NVY-M",
            title: "Statement Cotton Tee — Navy (M)",
            qty: 1,
            unit_price: 1499,
          },
        ],
      },
      payment: {
        event: "payment.captured",
        gateway: "razorpay_upi",
        payload: {
          payment: {
            id: "pay_Q8xP9k4MnL2w5T",
            order_id: "ORD-2026-88419",
            amount: 149900,
            currency: "INR",
            method: "upi",
            vpa: "ananya.iyer@ybl",
            status: "captured",
            captured_at: "2026-12-29T19:16:08Z",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88419",
        warehouse_code: "MUM-WH-01",
        payment_status: "PAID_PREPAID",
        payment_ref: "pay_Q8xP9k4MnL2w5T",
        cod_amount: 0,
        currency: "INR",
        order_value: 1499,
        shipping_address: {
          city: "Mumbai",
          state: "MH",
          pincode: "400050",
        },
        items: [
          {
            sku_code: "DM-TEE-NVY-M",
            qty: 1,
            bin_hint: "B-08-11",
          },
        ],
      },
      ga4: {
        client_id: "581029384.1735499801",
        event: "purchase",
        ecommerce: {
          value: "₹1,499",
          currency: "INR",
          payment_type: "UPI",
          items: [
            {
              item_id: "DM-TEE-NVY-M",
              item_name: "Statement Cotton Tee",
              price: 1499,
              quantity: 1,
            },
          ],
        },
      },
    },
    expectedSchemas: {
      storefront: {
        order_id: "ORD-2026-88419",
        currency: "INR",
        subtotal: 1499,
        items: [{ sku_code: "DM-TEE-NVY-M", qty: 1, unit_price: 1499 }],
      },
      payment: {
        event: "payment.captured",
        payload: {
          payment: {
            order_id: "ORD-2026-88419",
            amount: 149900,
            currency: "INR",
            status: "captured",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88419",
        warehouse_code: "MUM-WH-01",
        items: [{ sku_code: "DM-TEE-NVY-M", qty: 1 }],
      },
      ga4: {
        client_id: "581029384.1735499801",
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88419",
          value: 1499,
          currency: "INR",
          payment_type: "UPI",
          items: [
            {
              item_id: "DM-TEE-NVY-M",
              item_name: "Statement Cotton Tee",
              price: 1499,
              quantity: 1,
            },
          ],
        },
      },
    },
    suggestedFixes: {
      ga4: {
        client_id: "581029384.1735499801",
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88419",
          value: 1499,
          currency: "INR",
          payment_type: "UPI",
          items: [
            {
              item_id: "DM-TEE-NVY-M",
              item_name: "Statement Cotton Tee",
              price: 1499,
              quantity: 1,
            },
          ],
        },
      },
    },
    funnelHealthy: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Normal storefront event ingestion.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Numeric price & item_id present.",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "All checkout steps verified in GTM preview.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 2124,
        conversionFromPrevPct: 68.0,
        conversionFromTopPct: 7.48,
        status: "healthy",
        note: "Numeric INR value and transaction_id accepted by GA4 MP.",
      },
    ],
    funnelIncident: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "PDP tracking unaffected.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Cart tracking unaffected.",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "Checkout events pass schema validation.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 1680,
        conversionFromPrevPct: 53.8,
        conversionFromTopPct: 5.92,
        status: "drop-off",
        note: "False 14.2% ROAS/attribution drop: 186 valid paid orders rejected by GA4 collector (string value + missing transaction_id).",
      },
    ],
    sqlDiagnostics: {
      title: "Confirmed Orders Missing in GA4 Purchase Events (Attribution Gap)",
      postgresQuery: `SELECT
  pw.order_id,
  pw.captured_at AT TIME ZONE 'Asia/Kolkata' AS captured_ist,
  pw.amount_paise / 100 AS amount_inr,
  wo.http_status AS wms_http_status,
  ga.raw_value_field,
  ga.transaction_id AS ga4_txn_id,
  ga.validation_error
FROM payment_webhooks pw
INNER JOIN wms_orders wo
  ON pw.order_id = wo.order_id AND wo.http_status = 200
LEFT JOIN ga4_events ga
  ON pw.order_id = ga.order_ref AND ga.event_name = 'purchase'
WHERE pw.status = 'captured'
  AND (ga.transaction_id IS NULL OR ga.validation_error IS NOT NULL)
  AND pw.captured_at >= NOW() - INTERVAL '4 hours'
ORDER BY pw.captured_at DESC
LIMIT 50;`,
      bigqueryQuery: `SELECT
  pw.order_id,
  DATETIME(pw.captured_at, 'Asia/Kolkata') AS captured_ist,
  DIV(pw.amount_paise, 100) AS amount_inr,
  wo.http_status AS wms_http_status,
  ga.raw_value_field,
  ga.transaction_id AS ga4_txn_id,
  ga.validation_error
FROM \`d2c_prod.payment_webhooks\` pw
INNER JOIN \`d2c_prod.wms_orders\` wo
  ON pw.order_id = wo.order_id AND wo.http_status = 200
LEFT JOIN \`d2c_prod.ga4_events\` ga
  ON pw.order_id = ga.order_ref AND ga.event_name = 'purchase'
WHERE pw.status = 'captured'
  AND (ga.transaction_id IS NULL OR ga.validation_error IS NOT NULL)
  AND pw.captured_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 4 HOUR)
ORDER BY pw.captured_at DESC
LIMIT 50;`,
      summaryNote:
        "186 fulfilled orders (₹2,78,814 in attributed revenue) were dropped from Meta/Google Ads ROAS reporting due to formatted string value & missing transaction_id.",
      affectedOrders: [
        {
          orderId: "ORD-2026-88419",
          timestampIst: "30 Dec, 00:46 IST",
          skuCode: "DM-TEE-NVY-M",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1499,
          wmsStatus: "SYNCED",
          ga4Status: "DROPPED_SCHEMA",
          rootCauseTag: "value string + no txn_id",
        },
        {
          orderId: "ORD-2026-88415",
          timestampIst: "30 Dec, 00:43 IST",
          skuCode: "DM-BOXER-BLK-M",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1299,
          wmsStatus: "SYNCED",
          ga4Status: "DROPPED_SCHEMA",
          rootCauseTag: "value string + no txn_id",
        },
        {
          orderId: "ORD-2026-88411",
          timestampIst: "30 Dec, 00:40 IST",
          skuCode: "DM-VEST-WHT-L",
          paymentStatus: "CAPTURED",
          paymentMethod: "Wallet",
          amountInr: 999,
          wmsStatus: "SYNCED",
          ga4Status: "DROPPED_SCHEMA",
          rootCauseTag: "value string + no txn_id",
        },
        {
          orderId: "ORD-2026-88404",
          timestampIst: "30 Dec, 00:36 IST",
          skuCode: "DM-TEE-NVY-L",
          paymentStatus: "CAPTURED",
          paymentMethod: "Card",
          amountInr: 1499,
          wmsStatus: "SYNCED",
          ga4Status: "DROPPED_SCHEMA",
          rootCauseTag: "value string + no txn_id",
        },
      ],
    },
  },
  {
    id: "exchange-race-409",
    title: "Size Exchange Race Condition",
    shortTitle: "Exchange Race 409",
    subtitle:
      "Duplicate exchange_id dispatched without idempotency key triggers inventory lock conflict.",
    badgeLabel: "409 Conflict",
    expectedHttpCode: 409,
    severity: "P1 - High",
    failingStageId: "wms",
    failingOwner: "Commerce Middleware Engineering Team",
    orderId: "ORD-2026-88427",
    customerName: "Vikramaditya Nair",
    city: "Hyderabad, TS",
    amountInr: 1299,
    estimatedAffectedOrders: 64,
    revenueAtRiskInr: 83136,
    baselineKpiImpact: {
      checkoutDropPct: 0.9,
      wmsDropPct: 3.1,
      ga4DropPct: 0.2,
    },
    defaultPayloads: {
      storefront: {
        cart_id: "EXG-CRT-51029",
        order_id: "ORD-2026-88427",
        flow_type: "size_exchange",
        exchange_id: "EXG-2026-44108",
        currency: "INR",
        subtotal: 1299,
        from_sku: "DM-TEE-NVY-M",
        to_sku: "DM-TEE-NVY-L",
        customer: {
          name: "Vikramaditya Nair",
          phone: "+91-97XXXXXX09",
          city: "Hyderabad",
          pincode: "500081",
        },
      },
      payment: {
        event: "payment.captured",
        gateway: "razorpay_upi",
        payload: {
          payment: {
            id: "pay_Q8xT4r7KpN1v9B",
            order_id: "ORD-2026-88427",
            amount: 129900,
            currency: "INR",
            method: "upi",
            vpa: "vikram.nair@oksbi",
            status: "captured",
            captured_at: "2026-12-29T19:17:41Z",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88427",
        exchange_id: "EXG-2026-44108",
        flow_type: "size_exchange",
        warehouse_code: "HYD-WH-01",
        payment_status: "PAID_EXCHANGE_HOLD",
        lock_ttl_seconds: 300,
        retry_attempt: 2,
        currency: "INR",
        order_value: 1299,
        items: [
          {
            sku_code: "DM-TEE-NVY-L",
            replace_from_sku: "DM-TEE-NVY-M",
            qty: 1,
          },
        ],
      },
      ga4: {
        client_id: "741852963.1735499912",
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88427",
          value: 1299,
          currency: "INR",
          payment_type: "EXCHANGE_ZERO_DELTA",
          items: [
            {
              item_id: "DM-TEE-NVY-L",
              item_name: "Statement Cotton Tee",
              price: 1299,
              quantity: 1,
            },
          ],
        },
      },
    },
    expectedSchemas: {
      storefront: {
        order_id: "ORD-2026-88427",
        exchange_id: "EXG-2026-44108",
        flow_type: "size_exchange",
      },
      payment: {
        event: "payment.captured",
        payload: {
          payment: {
            order_id: "ORD-2026-88427",
            amount: 129900,
            currency: "INR",
            status: "captured",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88427",
        exchange_id: "EXG-2026-44108",
        idempotency_key: "idem_EXG-2026-44108_v1",
        flow_type: "size_exchange",
        warehouse_code: "HYD-WH-01",
        payment_status: "PAID_EXCHANGE_HOLD",
        lock_ttl_seconds: 300,
        retry_attempt: 2,
        currency: "INR",
        order_value: 1299,
        items: [
          {
            sku_code: "DM-TEE-NVY-L",
            replace_from_sku: "DM-TEE-NVY-M",
            qty: 1,
          },
        ],
      },
      ga4: {
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88427",
          value: 1299,
          currency: "INR",
        },
      },
    },
    suggestedFixes: {
      wms: {
        order_id: "ORD-2026-88427",
        exchange_id: "EXG-2026-44108",
        idempotency_key: "idem_EXG-2026-44108_v1",
        flow_type: "size_exchange",
        warehouse_code: "HYD-WH-01",
        payment_status: "PAID_EXCHANGE_HOLD",
        lock_ttl_seconds: 300,
        retry_attempt: 2,
        currency: "INR",
        order_value: 1299,
        items: [
          {
            sku_code: "DM-TEE-NVY-L",
            replace_from_sku: "DM-TEE-NVY-M",
            qty: 1,
          },
        ],
      },
    },
    funnelHealthy: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Exchange & repeat buyers browsing size charts.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Replacement size L selected cleanly.",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "Exchange hold verified with idempotency key.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 2124,
        conversionFromPrevPct: 68.0,
        conversionFromTopPct: 7.48,
        status: "healthy",
        note: "No duplicate lock conflicts; premature refunds suppressed.",
      },
    ],
    funnelIncident: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Normal exchange portal traffic.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Replacement size M → L request created.",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3060,
        conversionFromPrevPct: 53.9,
        conversionFromTopPct: 10.77,
        status: "impacted",
        note: "64 duplicate exchange lock retries rejected (409), triggering premature refund timer.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 2060,
        conversionFromPrevPct: 67.3,
        conversionFromTopPct: 7.25,
        status: "impacted",
        note: "Risk of double fulfillment or auto-refund before reverse pickup.",
      },
    ],
    sqlDiagnostics: {
      title: "Duplicate Exchange Requests Triggering WMS 409 Lock Conflicts",
      postgresQuery: `SELECT
  wo.order_id,
  wo.exchange_id,
  COUNT(*) AS duplicate_attempts,
  BOOL_OR(wo.idempotency_key IS NOT NULL) AS has_idempotency_key,
  MAX(wo.http_status) AS last_http_status,
  MAX(pw.amount_paise) / 100 AS order_value_inr
FROM wms_orders wo
JOIN payment_webhooks pw
  ON wo.order_id = pw.order_id
WHERE wo.flow_type = 'size_exchange'
  AND wo.http_status = 409
  AND wo.created_at >= NOW() - INTERVAL '6 hours'
GROUP BY wo.order_id, wo.exchange_id
HAVING COUNT(*) > 1
ORDER BY duplicate_attempts DESC;`,
      bigqueryQuery: `SELECT
  wo.order_id,
  wo.exchange_id,
  COUNT(*) AS duplicate_attempts,
  LOGICAL_OR(wo.idempotency_key IS NOT NULL) AS has_idempotency_key,
  MAX(wo.http_status) AS last_http_status,
  DIV(MAX(pw.amount_paise), 100) AS order_value_inr
FROM \`d2c_prod.wms_orders\` wo
JOIN \`d2c_prod.payment_webhooks\` pw
  USING (order_id)
WHERE wo.flow_type = 'size_exchange'
  AND wo.http_status = 409
  AND wo.created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 6 HOUR)
GROUP BY wo.order_id, wo.exchange_id
HAVING COUNT(*) > 1
ORDER BY duplicate_attempts DESC;`,
      summaryNote:
        "64 size-exchange requests (₹83,136) hit WMS inventory lock conflicts due to retries lacking an idempotency_key header/field.",
      affectedOrders: [
        {
          orderId: "ORD-2026-88427",
          timestampIst: "30 Dec, 00:47 IST",
          skuCode: "DM-TEE-NVY-L",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1299,
          wmsStatus: "LOCK_CONFLICT_409",
          ga4Status: "MATCHED",
          rootCauseTag: "Missing idempotency_key",
        },
        {
          orderId: "ORD-2026-88422",
          timestampIst: "30 Dec, 00:44 IST",
          skuCode: "DM-BOXER-BLK-XL",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1499,
          wmsStatus: "LOCK_CONFLICT_409",
          ga4Status: "MATCHED",
          rootCauseTag: "Missing idempotency_key",
        },
        {
          orderId: "ORD-2026-88418",
          timestampIst: "30 Dec, 00:39 IST",
          skuCode: "DM-TRNK-GRY-L",
          paymentStatus: "CAPTURED",
          paymentMethod: "Card",
          amountInr: 999,
          wmsStatus: "LOCK_CONFLICT_409",
          ga4Status: "MATCHED",
          rootCauseTag: "Missing idempotency_key",
        },
      ],
    },
  },
  {
    id: "healthy-order",
    title: "Healthy End-to-End Order",
    shortTitle: "Healthy Order",
    subtitle:
      "Baseline green trace across Storefront, HMAC payment webhook, WMS allocation, and GA4.",
    badgeLabel: "200 OK",
    expectedHttpCode: 200,
    severity: "None",
    failingStageId: null,
    failingOwner: null,
    orderId: "ORD-2026-88435",
    customerName: "Meera Kulkarni",
    city: "Pune, MH",
    amountInr: 1998,
    estimatedAffectedOrders: 0,
    revenueAtRiskInr: 0,
    baselineKpiImpact: {
      checkoutDropPct: 0,
      wmsDropPct: 0,
      ga4DropPct: 0,
    },
    defaultPayloads: {
      storefront: {
        cart_id: "CRT-992301",
        order_id: "ORD-2026-88435",
        channel: "web_headless_d2c",
        currency: "INR",
        subtotal: 1998,
        customer: {
          name: "Meera Kulkarni",
          phone: "+91-98XXXXXX77",
          city: "Pune",
          pincode: "411004",
        },
        items: [
          {
            sku_code: "DM-BOXER-BLK-L",
            title: "Deo-Soft Microfiber Boxer — Black (L)",
            qty: 1,
            unit_price: 999,
          },
          {
            sku_code: "DM-TEE-NVY-M",
            title: "Statement Cotton Tee — Navy (M)",
            qty: 1,
            unit_price: 999,
          },
        ],
      },
      payment: {
        event: "payment.captured",
        gateway: "razorpay_upi",
        payload: {
          payment: {
            id: "pay_Q8xW1q8ZrK6y2M",
            order_id: "ORD-2026-88435",
            amount: 199800,
            currency: "INR",
            method: "upi",
            vpa: "meera.k@okhdfcbank",
            status: "captured",
            captured_at: "2026-12-29T19:18:10Z",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88435",
        warehouse_code: "PNQ-WH-01",
        payment_status: "PAID_PREPAID",
        payment_ref: "pay_Q8xW1q8ZrK6y2M",
        cod_amount: 0,
        currency: "INR",
        order_value: 1998,
        shipping_address: {
          city: "Pune",
          state: "MH",
          pincode: "411004",
        },
        items: [
          { sku_code: "DM-BOXER-BLK-L", qty: 1, bin_hint: "C-04-02" },
          { sku_code: "DM-TEE-NVY-M", qty: 1, bin_hint: "B-08-11" },
        ],
      },
      ga4: {
        client_id: "904182736.1735500012",
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88435",
          value: 1998,
          currency: "INR",
          payment_type: "UPI",
          items: [
            {
              item_id: "DM-BOXER-BLK-L",
              item_name: "Deo-Soft Microfiber Boxer",
              price: 999,
              quantity: 1,
            },
            {
              item_id: "DM-TEE-NVY-M",
              item_name: "Statement Cotton Tee",
              price: 999,
              quantity: 1,
            },
          ],
        },
      },
    },
    expectedSchemas: {
      storefront: {
        order_id: "ORD-2026-88435",
        currency: "INR",
        subtotal: 1998,
        items: [
          { sku_code: "DM-BOXER-BLK-L", qty: 1, unit_price: 999 },
          { sku_code: "DM-TEE-NVY-M", qty: 1, unit_price: 999 },
        ],
      },
      payment: {
        event: "payment.captured",
        payload: {
          payment: {
            order_id: "ORD-2026-88435",
            amount: 199800,
            currency: "INR",
            status: "captured",
          },
        },
      },
      wms: {
        order_id: "ORD-2026-88435",
        warehouse_code: "PNQ-WH-01",
        items: [
          { sku_code: "DM-BOXER-BLK-L", qty: 1 },
          { sku_code: "DM-TEE-NVY-M", qty: 1 },
        ],
      },
      ga4: {
        event: "purchase",
        ecommerce: {
          transaction_id: "ORD-2026-88435",
          value: 1998,
          currency: "INR",
        },
      },
    },
    suggestedFixes: {},
    funnelHealthy: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Strong sale-day organic & paid social acquisition.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Bundle upsells driving higher AOV (₹1,998).",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "Fast UPI intent flow via Razorpay.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 2124,
        conversionFromPrevPct: 68.0,
        conversionFromTopPct: 7.48,
        status: "healthy",
        note: "End-to-end parity across Payment, WMS & GA4.",
      },
    ],
    funnelIncident: [
      {
        step: "PDP View",
        eventName: "view_item",
        sessions: 28400,
        conversionFromPrevPct: 100,
        conversionFromTopPct: 100,
        status: "healthy",
        note: "Strong sale-day organic & paid social acquisition.",
      },
      {
        step: "Add to Cart",
        eventName: "add_to_cart",
        sessions: 5680,
        conversionFromPrevPct: 20.0,
        conversionFromTopPct: 20.0,
        status: "healthy",
        note: "Bundle upsells driving higher AOV (₹1,998).",
      },
      {
        step: "Begin Checkout",
        eventName: "begin_checkout",
        sessions: 3124,
        conversionFromPrevPct: 55.0,
        conversionFromTopPct: 11.0,
        status: "healthy",
        note: "Fast UPI intent flow via Razorpay.",
      },
      {
        step: "Purchase Tracked",
        eventName: "purchase",
        sessions: 2124,
        conversionFromPrevPct: 68.0,
        conversionFromTopPct: 7.48,
        status: "healthy",
        note: "End-to-end parity across Payment, WMS & GA4.",
      },
    ],
    sqlDiagnostics: {
      title: "Healthy Order Reconciliation Parity Check",
      postgresQuery: `SELECT
  pw.order_id,
  pw.captured_at AT TIME ZONE 'Asia/Kolkata' AS captured_ist,
  pw.amount_paise / 100 AS amount_inr,
  wo.http_status AS wms_http_status,
  ga.event_status AS ga4_status
FROM payment_webhooks pw
INNER JOIN wms_orders wo ON pw.order_id = wo.order_id
INNER JOIN ga4_events ga ON pw.order_id = ga.transaction_id
WHERE pw.order_id = 'ORD-2026-88435'
  AND wo.http_status = 200
  AND ga.event_status = 'MATCHED';`,
      bigqueryQuery: `SELECT
  pw.order_id,
  DATETIME(pw.captured_at, 'Asia/Kolkata') AS captured_ist,
  DIV(pw.amount_paise, 100) AS amount_inr,
  wo.http_status AS wms_http_status,
  ga.event_status AS ga4_status
FROM \`d2c_prod.payment_webhooks\` pw
INNER JOIN \`d2c_prod.wms_orders\` wo USING (order_id)
INNER JOIN \`d2c_prod.ga4_events\` ga ON pw.order_id = ga.transaction_id
WHERE pw.order_id = 'ORD-2026-88435'
  AND wo.http_status = 200
  AND ga.event_status = 'MATCHED';`,
      summaryNote:
        "100% reconciliation parity verified across Payment Gateway, WMS Allocation, and GA4 Measurement Protocol.",
      affectedOrders: [
        {
          orderId: "ORD-2026-88435",
          timestampIst: "30 Dec, 00:48 IST",
          skuCode: "DM-BOXER-BLK-L",
          paymentStatus: "CAPTURED",
          paymentMethod: "UPI",
          amountInr: 1998,
          wmsStatus: "SYNCED",
          ga4Status: "MATCHED",
          rootCauseTag: "Healthy baseline",
        },
        {
          orderId: "ORD-2026-88433",
          timestampIst: "30 Dec, 00:46 IST",
          skuCode: "DM-TEE-NVY-M",
          paymentStatus: "CAPTURED",
          paymentMethod: "Card",
          amountInr: 1499,
          wmsStatus: "SYNCED",
          ga4Status: "MATCHED",
          rootCauseTag: "Healthy baseline",
        },
      ],
    },
  },
];

export const SCENARIO_MAP: Record<ScenarioId, ScenarioDefinition> =
  Object.fromEntries(SCENARIOS.map((s) => [s.id, s])) as Record<
    ScenarioId,
    ScenarioDefinition
  >;

export function isValidScenarioId(value: string): value is ScenarioId {
  return value in SCENARIO_MAP;
}
