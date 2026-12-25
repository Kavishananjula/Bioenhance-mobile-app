// src/database/reportDB.js
// Daily, weekly, monthly reports — computed from local SQLite data

import { getDB } from './db';

// ─────────────────────────────────────────────────────────────────────────────
// DAILY SUMMARY
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get today's summary. Computed live from invoices + daily_summary cache.
 * Falls back to a default structure if no data exists yet.
 */
export const getDailySummary = async (userId = null) => {
  const db = getDB();

  const userFilter = userId ? 'AND created_by = ?' : '';
  const params = userId ? [userId] : [];

  // Live sales & cash collected (all-time & today)
  const allTimeSales = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(total_amount), 0)        AS total_sales_all,
       COUNT(*)                              AS total_invoices_all,
       COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0)
                                             AS total_cash_all
     FROM invoices
     WHERE 1=1 ${userFilter}`,
    params
  );

  const todaySales = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(total_amount), 0)        AS total_sales_today,
       COUNT(*)                              AS total_invoices_today,
       COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0)
                                             AS total_cash_today
     FROM invoices
     WHERE (date(sale_date) = date('now', 'localtime') OR date(sale_date) = date('now') OR substr(sale_date, 1, 10) = strftime('%Y-%m-%d', 'now', 'localtime')) ${userFilter}`,
    params
  );

  const packagesRow = await db.getFirstAsync(
    `SELECT COALESCE(SUM(ii.quantity), 0) AS total_packages_sold
     FROM invoice_items ii
     JOIN invoices i ON i.id = ii.invoice_id
     WHERE (date(i.sale_date) = date('now', 'localtime') OR date(i.sale_date) = date('now') OR substr(i.sale_date, 1, 10) = strftime('%Y-%m-%d', 'now', 'localtime'))`,
  );

  const allPackagesRow = await db.getFirstAsync(
    `SELECT COALESCE(SUM(ii.quantity), 0) AS total_packages_all
     FROM invoice_items ii`,
  );

  // Receipts submitted count and deposited amount (from receipts table)
  const receiptsRow = await db.getFirstAsync(
    `SELECT
       COUNT(*) AS total_receipts,
       COALESCE(SUM(amount), 0) AS total_deposited
     FROM receipts`
  );

  const targetRow = await db.getFirstAsync(
    "SELECT value FROM app_settings WHERE key = 'daily_target'"
  );
  const dailyTarget = parseFloat(targetRow?.value || '50000');

  const totalReceiptsCount = receiptsRow?.total_receipts || 0;
  const totalDeposited = receiptsRow?.total_deposited || 0;

  // Use all-time cash collected to accurately reconcile against all-time CDM receipts
  const cashCollected = allTimeSales?.total_cash_all || 0;
  const totalSales = allTimeSales?.total_sales_all || 0;

  // Accurate bank due calculation: Cash Collected - Total Deposited via Receipts
  const netBankDifference = cashCollected - totalDeposited;
  const bankDue = Math.max(0, netBankDifference);
  const bankExcess = Math.max(0, -netBankDifference);

  return {
    total_sales_lkr:          totalSales,
    today_sales_lkr:          todaySales?.total_sales_today || 0,
    total_invoices:           (todaySales?.total_invoices_today > 0 ? todaySales.total_invoices_today : allTimeSales?.total_invoices_all) || 0,
    total_invoices_all:       allTimeSales?.total_invoices_all || 0,
    total_packages_sold:      (packagesRow?.total_packages_sold > 0 ? packagesRow.total_packages_sold : allPackagesRow?.total_packages_all) || 0,
    total_packages_all:       allPackagesRow?.total_packages_all || 0,
    total_cash_collected:     cashCollected,
    today_cash_collected:     todaySales?.total_cash_today || 0,
    total_deposited:          totalDeposited,
    daily_target_lkr:         dailyTarget,
    due_amount:               bankDue,
    excess_amount:            bankExcess,
    is_due:                   bankDue > 0,
    is_excess:                bankExcess > 0,
    total_receipts_submitted: totalReceiptsCount,
  };
};

/**
 * Get daily history — list of per-day summaries for the last N days.
 */
export const getDailyHistory = async (days = 30) => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT
       date(i.sale_date) AS date,
       COALESCE(SUM(i.total_amount), 0)  AS total_sales,
       COUNT(DISTINCT i.id)              AS total_invoices,
       COALESCE(SUM(ii.quantity), 0)     AS total_packages
     FROM invoices i
     LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
     WHERE i.sale_date >= datetime('now', 'localtime', ?)
     GROUP BY date(i.sale_date)
     ORDER BY date DESC`,
    [`-${days} days`]
  );
};

/**
 * Get daily history of products sold by date, product_name, and weight_grams.
 * Returns array of { sale_date, is_today, product_name, weight_grams, weight_label, qty, revenue }.
 */
export const getProductSoldDailyHistory = async (limit = 30) => {
  const db = getDB();

  // Query actual sales grouped by sale date, product name, and weight
  const rows = await db.getAllAsync(
    `SELECT
       date(i.sale_date)   AS sale_date,
       ii.product_name,
       ii.weight_grams,
       SUM(ii.quantity)    AS qty,
       SUM(ii.total_price) AS revenue
     FROM invoice_items ii
     JOIN invoices i ON i.id = ii.invoice_id
     GROUP BY date(i.sale_date), ii.product_name, ii.weight_grams
     ORDER BY date(i.sale_date) DESC, qty DESC
     LIMIT ?`,
    [limit]
  );

  const todayStr = new Date().toISOString().split('T')[0];

  if (rows && rows.length > 0) {
    return rows.map((r) => {
      const isToday = r.sale_date === todayStr;
      const gLabel =
        r.weight_grams >= 1000
          ? `${r.weight_grams / 1000}kg`
          : `${r.weight_grams || 100}g`;
      return {
        id: `${r.sale_date}-${r.product_name}-${r.weight_grams}`,
        sale_date: r.sale_date,
        is_today: isToday,
        product_name: r.product_name,
        weight_grams: r.weight_grams || 100,
        weight_label: gLabel,
        qty: r.qty || 0,
        revenue: r.revenue || 0,
      };
    });
  }

  // When no items have been sold yet, return empty array for clean state
  return [];
};

// ─────────────────────────────────────────────────────────────────────────────
// WEEKLY REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get weekly report data for the last N weeks.
 * Returns one row per week with sales, invoices, packages, and product breakdown.
 */
export const getWeeklyReports = async (weeks = 8) => {
  const db = getDB();

  // Aggregate invoices by week (without joining items to avoid Cartesian duplication)
  const rows = await db.getAllAsync(
    `SELECT
       strftime('%Y', sale_date)                              AS year,
       strftime('%W', sale_date)                             AS week_number,
       date(sale_date, 'weekday 0', '-6 days')               AS week_start,
       date(sale_date, 'weekday 0')                          AS week_end,
       COALESCE(SUM(total_amount), 0)                        AS total_sales,
       COUNT(*)                                              AS total_invoices,
       COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0) AS total_receipts
     FROM invoices
     WHERE sale_date >= datetime('now', 'localtime', ?)
     GROUP BY year, week_number
     ORDER BY year DESC, week_number DESC
     LIMIT ?`,
    [`-${weeks * 7} days`, weeks]
  );

  // For each week, compute total packages & accurate product breakdown
  const result = [];
  for (const row of rows) {
    const weekPattern = `${row.year}-${row.week_number}`;

    const pkgRow = await db.getFirstAsync(
      `SELECT COALESCE(SUM(ii.quantity), 0) AS total_packages
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       WHERE strftime('%Y-%W', i.sale_date) = ?`,
      [weekPattern]
    );

    const breakdown = await db.getAllAsync(
      `SELECT
         ii.product_name,
         ii.weight_grams,
         SUM(ii.quantity)      AS qty,
         SUM(ii.total_price)   AS revenue
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       WHERE strftime('%Y-%W', i.sale_date) = ?
       GROUP BY ii.product_name, ii.weight_grams
       ORDER BY qty DESC`,
      [weekPattern]
    );

    const productBreakdown = (breakdown || []).map((b) => {
      const gLabel =
        b.weight_grams >= 1000
          ? `${b.weight_grams / 1000}kg`
          : `${b.weight_grams}g`;
      return {
        product_name: b.product_name,
        weight_grams: b.weight_grams,
        label: `${b.product_name} (${gLabel})`,
        qty: b.qty || 0,
        revenue: b.revenue || 0,
      };
    });

    result.push({
      id: `${row.year}-W${row.week_number}`,
      year: parseInt(row.year),
      week_number: parseInt(row.week_number),
      date_range: `${row.week_start} → ${row.week_end}`,
      total_sales: row.total_sales,
      total_invoices: row.total_invoices,
      total_packages: pkgRow?.total_packages || 0,
      total_receipts: row.total_receipts,
      product_breakdown: productBreakdown,
    });
  }
  return result;
};

// ─────────────────────────────────────────────────────────────────────────────
// MONTHLY REPORTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get monthly report data for the last N months.
 */
export const getMonthlyReports = async (months = 12) => {
  const db = getDB();

  // Aggregate invoices by month (without joining items to avoid Cartesian duplication)
  const rows = await db.getAllAsync(
    `SELECT
       strftime('%Y', sale_date)      AS year,
       strftime('%m', sale_date)      AS month,
       strftime('%Y-%m', sale_date)   AS year_month,
       COALESCE(SUM(total_amount), 0) AS total_sales,
       COUNT(*)                       AS total_invoices,
       COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0) AS total_receipts
     FROM invoices
     WHERE sale_date >= datetime('now', 'localtime', ?)
     GROUP BY year_month
     ORDER BY year_month DESC
     LIMIT ?`,
    [`-${months * 30} days`, months]
  );

  const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const result = [];
  for (const row of rows) {
    const ymPattern = row.year_month;

    const pkgRow = await db.getFirstAsync(
      `SELECT COALESCE(SUM(ii.quantity), 0) AS total_packages
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       WHERE strftime('%Y-%m', i.sale_date) = ?`,
      [ymPattern]
    );

    const breakdown = await db.getAllAsync(
      `SELECT
         ii.product_name,
         ii.weight_grams,
         SUM(ii.quantity)      AS qty,
         SUM(ii.total_price)   AS revenue
       FROM invoice_items ii
       JOIN invoices i ON i.id = ii.invoice_id
       WHERE strftime('%Y-%m', i.sale_date) = ?
       GROUP BY ii.product_name, ii.weight_grams
       ORDER BY qty DESC`,
      [ymPattern]
    );

    const productBreakdown = (breakdown || []).map((b) => {
      const gLabel =
        b.weight_grams >= 1000
          ? `${b.weight_grams / 1000}kg`
          : `${b.weight_grams}g`;
      return {
        product_name: b.product_name,
        weight_grams: b.weight_grams,
        label: `${b.product_name} (${gLabel})`,
        qty: b.qty || 0,
        revenue: b.revenue || 0,
      };
    });

    result.push({
      id: row.year_month,
      year: parseInt(row.year),
      month: parseInt(row.month),
      month_name: monthNames[parseInt(row.month)] || row.month,
      label: `${monthNames[parseInt(row.month)]} ${row.year}`,
      total_sales: row.total_sales,
      total_invoices: row.total_invoices,
      total_packages: pkgRow?.total_packages || 0,
      total_receipts: row.total_receipts,
      product_breakdown: productBreakdown,
    });
  }

  return result;
};

// ─────────────────────────────────────────────────────────────────────────────
// BALANCE SUMMARY (replaces balanceAPI)
// ─────────────────────────────────────────────────────────────────────────────

export const getBalanceSummary = async () => {
  const db = getDB();
  const totals = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(total_amount), 0)    AS total_revenue,
       COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0) AS cash_collected,
       COUNT(*)                          AS total_invoices
     FROM invoices`
  );

  const receipts = await db.getFirstAsync(
    `SELECT COALESCE(SUM(amount), 0) AS total_deposited FROM receipts`
  );

  const cash = totals?.cash_collected || 0;
  const deposited = receipts?.total_deposited || 0;
  const due = Math.max(0, cash - deposited);

  return {
    available_balance: cash,
    total_revenue: totals?.total_revenue || 0,
    total_invoices: totals?.total_invoices || 0,
    total_deposited: deposited,
    due_amount: due,
  };
};

export const getTransactions = async ({ period = 'month', limit = 100 } = {}) => {
  const db = getDB();
  let dateFilter = '';
  if (period === 'today') dateFilter = `AND date(i.sale_date) = date('now','localtime')`;
  else if (period === 'week') dateFilter = `AND i.sale_date >= datetime('now','localtime','-7 days')`;
  else if (period === 'month') dateFilter = `AND i.sale_date >= datetime('now','localtime','-30 days')`;

  return await db.getAllAsync(
    `SELECT i.id, i.invoice_number, i.customer_name, i.total_amount,
            i.payment_method, i.payment_status, i.sale_date, i.created_at
     FROM invoices i
     WHERE 1=1 ${dateFilter}
     ORDER BY i.created_at DESC
     LIMIT ?`,
    [limit]
  );
};

/**
 * Admin: Get sales reports filtered by date range and Sales Rep.
 */
export const getAdminFilteredReports = async ({
  period = 'today', // 'today', 'week', 'month', 'all'
  repId = null,     // null for all reps, or specific user ID
} = {}) => {
  const db = getDB();
  let dateFilter = '';
  if (period === 'today') dateFilter = `AND (date(i.sale_date) = date('now','localtime') OR date(i.sale_date) = date('now') OR substr(i.sale_date, 1, 10) = strftime('%Y-%m-%d', 'now', 'localtime'))`;
  else if (period === 'week') dateFilter = `AND i.sale_date >= datetime('now','localtime','-7 days')`;
  else if (period === 'month') dateFilter = `AND i.sale_date >= datetime('now','localtime','-30 days')`;

  let repFilter = '';
  const params = [];
  if (repId && repId !== 'all') {
    repFilter = `AND i.created_by = ?`;
    params.push(repId);
  }

  // Summary aggregation
  const summary = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(i.total_amount), 0)                                                      AS total_sales,
       COUNT(DISTINCT i.id)                                                                  AS total_invoices,
       COALESCE(SUM(CASE WHEN i.payment_method = 'cash' THEN i.total_amount ELSE 0 END), 0)   AS cash_sales,
       COALESCE(SUM(CASE WHEN i.payment_method != 'cash' THEN i.total_amount ELSE 0 END), 0)  AS bank_sales
     FROM invoices i
     WHERE 1=1 ${dateFilter} ${repFilter}`,
    params
  );

  // Invoices list with rep name
  const invoices = await db.getAllAsync(
    `SELECT i.id, i.invoice_number, i.customer_name, i.total_amount,
            i.payment_method, i.payment_status, i.sale_date, i.created_at,
            i.created_by, COALESCE(u.full_name, 'Charith') AS rep_name
     FROM invoices i
     LEFT JOIN users u ON u.id = i.created_by
     WHERE 1=1 ${dateFilter} ${repFilter}
     ORDER BY i.created_at DESC
     LIMIT 200`,
    params
  );

  // Per-rep leaderboard
  const repBreakdown = await db.getAllAsync(
    `SELECT
       COALESCE(u.full_name, 'Charith')      AS rep_name,
       COALESCE(u.id, 'user-admin-charith')  AS rep_id,
       COUNT(DISTINCT i.id)                  AS invoices_count,
       COALESCE(SUM(i.total_amount), 0)      AS total_sales
     FROM invoices i
     LEFT JOIN users u ON u.id = i.created_by
     WHERE 1=1 ${dateFilter}
     GROUP BY COALESCE(u.full_name, 'Charith')
     ORDER BY total_sales DESC`
  );

  return {
    summary: {
      total_sales: summary?.total_sales || 0,
      total_invoices: summary?.total_invoices || 0,
      cash_sales: summary?.cash_sales || 0,
      bank_sales: summary?.bank_sales || 0,
    },
    invoices: invoices || [],
    rep_breakdown: repBreakdown || [],
  };
};

/**
 * Get comprehensive Payment Reconciliation:
 * Compares total sales & cash collected against bank/CDM deposits (receipts).
 * Computes exact due amount or excess deposits with packages count, grams, and per-date history.
 */
export const getPaymentReconciliation = async (userId = null) => {
  const db = getDB();

  // 1. Overall sales & cash collected (direct from invoices without row multiplication)
  const salesTotals = await db.getFirstAsync(`
    SELECT
      COALESCE(SUM(total_amount), 0) AS total_sales,
      COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0) AS total_cash_collected,
      COALESCE(SUM(COALESCE(due_amount, 0)), 0) AS total_customer_due,
      COUNT(*) AS total_invoices_count
    FROM invoices
  `);

  // Overall packages & grams from invoice_items
  const itemTotals = await db.getFirstAsync(`
    SELECT
      COALESCE(SUM(quantity), 0) AS total_packages,
      COALESCE(SUM(quantity * COALESCE(weight_grams, 0)), 0) AS total_grams
    FROM invoice_items
  `);

  // 2. Overall Bank/CDM Deposits (from receipts table)
  const depositTotals = await db.getFirstAsync(`
    SELECT
      COALESCE(SUM(amount), 0) AS total_deposited,
      COUNT(*) AS total_receipts
    FROM receipts
  `);

  const totalSales = salesTotals?.total_sales || 0;
  const totalCashCollected = salesTotals?.total_cash_collected || 0;
  const totalCustomerDue = salesTotals?.total_customer_due || 0;
  const totalPackages = itemTotals?.total_packages || 0;
  const totalGrams = itemTotals?.total_grams || 0;
  const totalDeposited = depositTotals?.total_deposited || 0;
  const totalReceiptsCount = depositTotals?.total_receipts || 0;

  const netBankDifference = totalCashCollected - totalDeposited;
  const bankDueAmount = Math.max(0, netBankDifference);
  const bankExcessAmount = Math.max(0, -netBankDifference);

  // 3. Today's Totals
  const todaySales = await db.getFirstAsync(`
    SELECT
      COALESCE(SUM(total_amount), 0) AS today_sales,
      COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0) AS today_cash_collected,
      COALESCE(SUM(COALESCE(due_amount, 0)), 0) AS today_customer_due,
      COUNT(*) AS today_invoices_count
    FROM invoices
    WHERE date(sale_date) = date('now', 'localtime')
  `);

  const todayItemTotals = await db.getFirstAsync(`
    SELECT
      COALESCE(SUM(ii.quantity), 0) AS today_packages,
      COALESCE(SUM(ii.quantity * COALESCE(ii.weight_grams, 0)), 0) AS today_grams
    FROM invoice_items ii
    JOIN invoices i ON i.id = ii.invoice_id
    WHERE date(i.sale_date) = date('now', 'localtime')
  `);

  const todayDeposits = await db.getFirstAsync(`
    SELECT COALESCE(SUM(amount), 0) AS today_deposited
    FROM receipts
    WHERE date(payment_date) = date('now', 'localtime')
  `);

  const tSales = todaySales?.today_sales || 0;
  const tCash = todaySales?.today_cash_collected || 0;
  const tCustDue = todaySales?.today_customer_due || 0;
  const tPackages = todayItemTotals?.today_packages || 0;
  const tGrams = todayItemTotals?.today_grams || 0;
  const tDeposited = todayDeposits?.today_deposited || 0;
  const todayNetDiff = tCash - tDeposited;
  const todayDue = Math.max(0, todayNetDiff);
  const todayExcess = Math.max(0, -todayNetDiff);

  // 4. Per-Day Breakdown (with dates)
  const dailyRows = await db.getAllAsync(`
    SELECT
      d.date,
      COALESCE(inv.sales, 0) AS sales,
      COALESCE(inv.cash_collected, 0) AS cash_collected,
      COALESCE(inv.customer_due, 0) AS customer_due,
      COALESCE(itm.packages, 0) AS packages,
      COALESCE(itm.grams, 0) AS grams,
      COALESCE(rcpt.deposited, 0) AS deposited
    FROM (
      SELECT DISTINCT date(sale_date) AS date FROM invoices
      UNION
      SELECT DISTINCT date(payment_date) AS date FROM receipts
    ) d
    LEFT JOIN (
      SELECT
        date(sale_date) AS date,
        SUM(total_amount) AS sales,
        SUM(COALESCE(paid_amount, total_amount)) AS cash_collected,
        SUM(COALESCE(due_amount, 0)) AS customer_due
      FROM invoices
      GROUP BY date(sale_date)
    ) inv ON inv.date = d.date
    LEFT JOIN (
      SELECT
        date(i.sale_date) AS date,
        SUM(ii.quantity) AS packages,
        SUM(ii.quantity * COALESCE(ii.weight_grams, 0)) AS grams
      FROM invoice_items ii
      JOIN invoices i ON i.id = ii.invoice_id
      GROUP BY date(i.sale_date)
    ) itm ON itm.date = d.date
    LEFT JOIN (
      SELECT
        date(payment_date) AS date,
        SUM(amount) AS deposited
      FROM receipts
      GROUP BY date(payment_date)
    ) rcpt ON rcpt.date = d.date
    ORDER BY d.date DESC
    LIMIT 30;
  `);

  const dailyHistory = (dailyRows || []).map((row) => {
    const diff = (row.cash_collected || 0) - (row.deposited || 0);
    return {
      date: row.date,
      sales: row.sales || 0,
      cash_collected: row.cash_collected || 0,
      customer_due: row.customer_due || 0,
      packages: row.packages || 0,
      grams: row.grams || 0,
      deposited: row.deposited || 0,
      net_difference: diff,
      is_due: diff > 0,
      is_excess: diff < 0,
      is_settled: diff === 0,
      due_amount: Math.max(0, diff),
      excess_amount: Math.max(0, -diff),
    };
  });

  return {
    overall: {
      total_sales: totalSales,
      total_cash_collected: totalCashCollected,
      total_customer_due: totalCustomerDue,
      total_packages: totalPackages,
      total_grams: totalGrams,
      total_deposited: totalDeposited,
      total_receipts_count: totalReceiptsCount,
      net_difference: netBankDifference,
      is_due: netBankDifference > 0,
      is_excess: netBankDifference < 0,
      is_settled: netBankDifference === 0,
      due_amount: bankDueAmount,
      excess_amount: bankExcessAmount,
    },
    today: {
      sales: tSales,
      cash_collected: tCash,
      customer_due: tCustDue,
      packages: tPackages,
      grams: tGrams,
      deposited: tDeposited,
      net_difference: todayNetDiff,
      is_due: todayNetDiff > 0,
      is_excess: todayNetDiff < 0,
      is_settled: todayNetDiff === 0,
      due_amount: todayDue,
      excess_amount: todayExcess,
    },
    daily_history: dailyHistory,
  };
};

export const reportDB = {
  getDailySummary, getDailyHistory, getProductSoldDailyHistory, getWeeklyReports,
  getMonthlyReports, getBalanceSummary, getTransactions,
  getAdminFilteredReports, getPaymentReconciliation,
};
export default reportDB;
