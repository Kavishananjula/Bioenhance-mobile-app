// src/services/printerService.js
// Specialized thermal printer service for Goojprt MTP-3B 80mm (3 Inch) Bluetooth Printer & POS machines

import { Platform, Linking } from 'react-native';
import * as Print from 'expo-print';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../utils/constants';
import { formatCurrency, formatDateTime } from '../utils/helpers';

export const DEFAULT_PRINTER_CONFIG = {
  type: 'bluetooth', // 'bluetooth' | 'system' | 'wifi'
  name: 'Goojprt MTP-3B',
  paperSize: '80mm', // '80mm' (3 inch) | '58mm' (2 inch)
  method: 'system', // 'system' (expo-print Android spooler) | 'rawbt' (ESC/POS driver)
  ip: '',
  port: '9100',
  autoPrint: false,
};

/**
 * Fetch saved printer settings or fallback to defaults
 */
export const getPrinterConfig = async () => {
  try {
    const [type, name, paperSize, method, autoPrint, ip, port] =
      await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_TYPE),
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_NAME),
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_PAPER_SIZE),
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_METHOD),
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_AUTO_PRINT),
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_IP),
        AsyncStorage.getItem(STORAGE_KEYS.PRINTER_PORT),
      ]);

    return {
      type: type || DEFAULT_PRINTER_CONFIG.type,
      name: name || DEFAULT_PRINTER_CONFIG.name,
      paperSize: paperSize || DEFAULT_PRINTER_CONFIG.paperSize,
      method: method || DEFAULT_PRINTER_CONFIG.method,
      autoPrint: autoPrint === 'true',
      ip: ip || DEFAULT_PRINTER_CONFIG.ip,
      port: port || DEFAULT_PRINTER_CONFIG.port,
    };
  } catch (error) {
    console.warn('Error loading printer config:', error);
    return DEFAULT_PRINTER_CONFIG;
  }
};

/**
 * Save printer configuration
 */
export const savePrinterConfig = async (config) => {
  try {
    const pairs = [
      [STORAGE_KEYS.PRINTER_TYPE, config.type || 'bluetooth'],
      [STORAGE_KEYS.PRINTER_NAME, config.name || 'Goojprt MTP-3B'],
      [STORAGE_KEYS.PRINTER_PAPER_SIZE, config.paperSize || '80mm'],
      [STORAGE_KEYS.PRINTER_METHOD, config.method || 'system'],
      [STORAGE_KEYS.PRINTER_AUTO_PRINT, config.autoPrint ? 'true' : 'false'],
    ];

    if (config.ip !== undefined) pairs.push([STORAGE_KEYS.PRINTER_IP, config.ip]);
    if (config.port !== undefined) pairs.push([STORAGE_KEYS.PRINTER_PORT, config.port]);

    await AsyncStorage.multiSet(pairs);
    return true;
  } catch (error) {
    console.error('Failed to save printer config:', error);
    throw error;
  }
};

/**
 * Open Bluetooth settings directly on the device
 */
export const openBluetoothSettings = async () => {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
      return true;
    } catch (_) {
      try {
        await Linking.openSettings();
        return true;
      } catch (err) {
        console.warn('Cannot open settings:', err);
      }
    }
  } else {
    try {
      await Linking.openURL('App-Prefs:root=Bluetooth');
    } catch (_) {
      await Linking.openSettings();
    }
  }
  return false;
};

/**
 * Generate 80mm (or 58mm) Thermal POS Receipt HTML
 */
export const generate80mmReceiptHtml = (invoice, config = DEFAULT_PRINTER_CONFIG) => {
  const is80mm = (config.paperSize || '80mm') === '80mm';
  const widthMm = is80mm ? '76mm' : '52mm';
  const paperMm = is80mm ? '80mm' : '58mm';

  const items = invoice.items || [];
  const finalPaid =
    invoice.paid_amount !== undefined && invoice.paid_amount !== null
      ? invoice.paid_amount
      : invoice.total_amount || 0;
  const finalDue =
    invoice.due_amount !== undefined && invoice.due_amount !== null
      ? invoice.due_amount
      : Math.max(0, (invoice.total_amount || 0) - finalPaid);

  const totalQty = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const formattedDate = formatDateTime(invoice.created_at || invoice.sale_date || new Date().toISOString());

  const itemsRows = items
    .map((item, index) => {
      const name = item.product_name || `Item ${index + 1}`;
      const qty = item.quantity || 1;
      const unit = formatCurrency(item.unit_price || 0);
      const total = formatCurrency(item.total_price || (qty * (item.unit_price || 0)));
      const weight = item.weight_grams ? ` (${item.weight_grams}g)` : '';

      return `
        <tr>
          <td colspan="3" class="item-name">${name}${weight}</td>
        </tr>
        <tr class="item-calc-row">
          <td class="item-qty">${qty} x ${unit}</td>
          <td class="item-empty"></td>
          <td class="item-total text-right">${total}</td>
        </tr>
      `;
    })
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt - ${invoice.invoice_number || 'POS'}</title>
  <style>
    @page {
      size: ${paperMm} auto;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      color: #000000 !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
    }
    .receipt-container {
      width: ${widthMm};
      max-width: 100%;
      margin: 0 auto;
      padding: 6px 2mm 25mm 2mm;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Sinhala', Arial, sans-serif;
      font-size: ${is80mm ? '13px' : '11px'};
      line-height: 1.35;
      color: #000000;
      font-weight: 700;
      -webkit-font-smoothing: antialiased;
      -webkit-text-stroke: 0.22px #000000;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .text-left { text-align: left; }
    .bold { font-weight: 900; }
    .uppercase { text-transform: uppercase; }

    .brand-title {
      font-size: ${is80mm ? '18px' : '15px'};
      font-weight: 900;
      letter-spacing: 0.5px;
      margin: 0;
      padding: 0;
      color: #000000;
      -webkit-text-stroke: 0.35px #000000;
    }
    .brand-sub {
      font-size: ${is80mm ? '11px' : '9.5px'};
      margin-top: 2px;
      font-weight: 700;
      color: #000000;
    }
    .brand-contact {
      font-size: ${is80mm ? '10.5px' : '9px'};
      margin-top: 2px;
      font-weight: 700;
      color: #000000;
    }

    .divider {
      border-top: 1.5px dashed #000;
      margin: 6px 0;
    }
    .double-divider {
      border-top: 2.5px solid #000;
      margin: 6px 0;
    }

    .meta-table, .calc-table {
      width: 100%;
      border-collapse: collapse;
    }
    .meta-table td {
      padding: 2px 0;
      font-size: ${is80mm ? '12px' : '10px'};
      font-weight: 700;
      color: #000000;
      -webkit-text-stroke: 0.18px #000000;
    }
    .meta-table td.bold {
      font-weight: 900;
      -webkit-text-stroke: 0.3px #000000;
    }

    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 4px;
    }
    .items-header th {
      border-bottom: 1.5px dashed #000;
      padding-bottom: 3px;
      font-size: ${is80mm ? '11px' : '9.5px'};
      font-weight: 900;
      text-transform: uppercase;
      color: #000000;
    }
    .item-name {
      padding-top: 5px;
      font-weight: 900;
      font-size: ${is80mm ? '13px' : '11px'};
      color: #000000;
      -webkit-text-stroke: 0.25px #000000;
    }
    .item-calc-row td {
      padding-bottom: 5px;
      font-size: ${is80mm ? '12.5px' : '10.5px'};
      font-weight: 800;
      color: #000000;
      -webkit-text-stroke: 0.25px #000000;
    }

    .calc-table td {
      padding: 2px 0;
      font-size: ${is80mm ? '12.5px' : '10.5px'};
      font-weight: 700;
      color: #000000;
      -webkit-text-stroke: 0.18px #000000;
    }
    .calc-table td.bold {
      font-weight: 900;
      -webkit-text-stroke: 0.3px #000000;
    }

    .total-highlight {
      font-size: ${is80mm ? '17px' : '14.5px'};
      font-weight: 900;
      color: #000000;
      -webkit-text-stroke: 0.4px #000000;
    }

    .badge-box {
      display: inline-block;
      border: 2px solid #000;
      padding: 3px 10px;
      font-weight: 900;
      font-size: ${is80mm ? '13px' : '11px'};
      letter-spacing: 1px;
      margin-top: 4px;
      color: #000000;
      -webkit-text-stroke: 0.25px #000000;
    }

    .barcode-block {
      text-align: center;
      margin: 8px 0 4px 0;
      font-family: monospace;
      letter-spacing: 3px;
      font-weight: 900;
      font-size: 13px;
      color: #000000;
    }

    .footer {
      text-align: center;
      font-size: ${is80mm ? '11px' : '9px'};
      margin-top: 8px;
      line-height: 1.35;
      font-weight: 700;
      color: #000000;
    }
    .feed-gap {
      height: 25mm; /* Feeds paper past tear bar on Goojprt MTP-3B */
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="text-center">
    <div class="brand-title">BIOENHANCE</div>
    <div class="brand-sub">Organic Agriculture & Spices POS</div>
    <div class="brand-contact">Matale, Sri Lanka | Tel: 066-2223456</div>
    <div class="brand-contact">Printer: Goojprt MTP-3B (80mm Thermal)</div>
  </div>

  <div class="divider"></div>

  <table class="meta-table">
    <tr>
      <td class="bold">INV #:</td>
      <td class="text-right bold">${invoice.invoice_number || 'N/A'}</td>
    </tr>
    <tr>
      <td>Date:</td>
      <td class="text-right">${formattedDate}</td>
    </tr>
    ${
      invoice.customer_name
        ? `<tr>
            <td>Customer:</td>
            <td class="text-right bold">${invoice.customer_name}</td>
          </tr>`
        : ''
    }
    ${
      invoice.customer_phone
        ? `<tr>
            <td>Phone:</td>
            <td class="text-right">${invoice.customer_phone}</td>
          </tr>`
        : ''
    }
    ${
      invoice.created_by
        ? `<tr>
            <td>Sales Rep:</td>
            <td class="text-right">${invoice.created_by}</td>
          </tr>`
        : ''
    }
  </table>

  <div class="divider"></div>

  <table class="items-table">
    <thead>
      <tr class="items-header">
        <th class="text-left">Description</th>
        <th></th>
        <th class="text-right">Amount (LKR)</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <div class="divider"></div>

  <table class="calc-table">
    <tr>
      <td>Total Items (${totalQty} pcs):</td>
      <td class="text-right">${formatCurrency(invoice.subtotal || invoice.total_amount || 0)}</td>
    </tr>
    ${
      invoice.discount_amount > 0
        ? `<tr>
            <td>Discount:</td>
            <td class="text-right">- ${formatCurrency(invoice.discount_amount)}</td>
          </tr>`
        : ''
    }
    <tr class="total-highlight">
      <td style="padding-top: 4px;">NET TOTAL:</td>
      <td class="text-right" style="padding-top: 4px;">${formatCurrency(invoice.total_amount || 0)}</td>
    </tr>
    <tr>
      <td style="padding-top: 4px;">Payment Method:</td>
      <td class="text-right uppercase bold" style="padding-top: 4px;">${invoice.payment_method || 'CASH'}</td>
    </tr>
    <tr>
      <td>Paid Amount:</td>
      <td class="text-right bold">${formatCurrency(finalPaid)}</td>
    </tr>
    ${
      finalDue > 0
        ? `<tr style="color: #000; font-weight: bold;">
            <td>Due Balance:</td>
            <td class="text-right">${formatCurrency(finalDue)}</td>
          </tr>`
        : `<tr>
            <td>Change:</td>
            <td class="text-right">${formatCurrency(Math.max(0, finalPaid - (invoice.total_amount || 0)))}</td>
          </tr>`
    }
  </table>

  <div class="text-center" style="margin-top: 6px;">
    <div class="badge-box">
      ${finalDue <= 0 ? 'PAID IN FULL' : 'PAYMENT DUE / CREDIT'}
    </div>
  </div>

  <div class="double-divider"></div>

  <div class="barcode-block">
    *${invoice.invoice_number || 'BIOENHANCE'}*
  </div>

  <div class="footer">
    <div>Thank you for your valuable business!</div>
    <div>Goods received in good condition.</div>
    <div style="margin-top: 4px; font-weight: bold;">*** BioEnhance Mobile POS ***</div>
  </div>

  <!-- Feeds extra blank space to clear Goojprt MTP-3B manual tear bar -->
  <div class="feed-gap"></div>
  </div>
</body>
</html>
  `;
};

/**
 * Generate 80mm Test Receipt HTML
 */
export const generate80mmTestReceiptHtml = (config = DEFAULT_PRINTER_CONFIG) => {
  const is80mm = (config.paperSize || '80mm') === '80mm';
  const widthMm = is80mm ? '76mm' : '52mm';
  const paperMm = is80mm ? '80mm' : '58mm';
  const now = new Date().toLocaleString();

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Printer Test Slip</title>
  <style>
    @page { size: ${paperMm} auto; margin: 0; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      color: #000000 !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
    }
    .receipt-container {
      width: ${widthMm};
      max-width: 100%;
      margin: 0 auto;
      padding: 6px 2mm 25mm 2mm;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Sinhala', Arial, sans-serif;
      font-size: ${is80mm ? '12.5px' : '10.5px'};
      line-height: 1.35;
      color: #000000;
      font-weight: 700;
      -webkit-font-smoothing: antialiased;
      -webkit-text-stroke: 0.22px #000000;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .bold { font-weight: 900; }
    .divider { border-top: 1.5px dashed #000; margin: 6px 0; }
    .double-divider { border-top: 2.5px solid #000; margin: 6px 0; }
    .box { border: 2px solid #000; padding: 6px; text-align: center; margin: 8px 0; font-weight: 900; }
    .feed-gap { height: 25mm; }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="text-center">
      <div style="font-size: 18px; font-weight: 900; -webkit-text-stroke: 0.35px #000;">GOOJPRT MTP-3B</div>
      <div style="font-size: 12px; font-weight: 900; margin-top: 2px;">80mm (3-INCH) BLUETOOTH PRINTER</div>
      <div style="font-size: 11px; font-weight: 700; margin-top: 2px;">BIOENHANCE APP HARDWARE TEST</div>
    </div>

    <div class="double-divider"></div>

    <div class="box">
      <div style="font-size: 15px; font-weight: 900;">CONNECTION OK!</div>
      <div style="font-size: 11px; font-weight: 700; margin-top: 2px;">Printer is ready for User & Admin</div>
    </div>

    <table style="width: 100%; font-size: 12px; font-weight: 700;">
      <tr>
        <td class="bold">Printer Model:</td>
        <td class="text-right">${config.name || 'Goojprt MTP-3B'}</td>
      </tr>
      <tr>
        <td class="bold">Paper Roll:</td>
        <td class="text-right">${config.paperSize || '80mm'} (Thermal)</td>
      </tr>
      <tr>
        <td class="bold">Interface:</td>
        <td class="text-right">Bluetooth / Wireless</td>
      </tr>
      <tr>
        <td class="bold">Default PIN:</td>
        <td class="text-right">0000 or 1234</td>
      </tr>
      <tr>
        <td class="bold">Test Date:</td>
        <td class="text-right">${now}</td>
      </tr>
    </table>

    <div class="divider"></div>

    <div style="font-size: 11px; font-weight: 700;">
      <div class="bold">FONT STYLES TEST:</div>
      <div>Normal: BioEnhance Organic Products</div>
      <div class="bold" style="-webkit-text-stroke: 0.3px #000;">Bold: Turmeric, Pepper, Cinnamon</div>
      <div>Sinhala: කහ කුඩු, ගම්මිරිස් කුඩු, මිරිස් කුඩු</div>
      <div style="letter-spacing: 2px; font-weight: 900;">Wide: 80MM 576 DOTS/LINE</div>
    </div>

    <div class="divider"></div>

    <div class="text-center" style="font-family: monospace; letter-spacing: 2px; font-weight: 900; font-size: 13px;">
      *GOOJPRT-MTP3B-PASS*
    </div>

    <div class="double-divider"></div>

    <div class="text-center" style="font-size: 11px; font-weight: 700;">
      Thermal Print Head Test Passed.<br/>
      Ready to print customer receipts & bills!
    </div>

    <div class="feed-gap"></div>
  </div>
</body>
</html>
  `;
};

/**
 * Print an invoice using configured method (Goojprt MTP-3B 80mm)
 */
export const printInvoiceReceipt = async (invoice, options = {}) => {
  const config = await getPrinterConfig();
  const html = generate80mmReceiptHtml(invoice, config);

  // Method 1: RawBT Android Intent (if chosen)
  if (config.method === 'rawbt' && Platform.OS === 'android') {
    try {
      const text = generateTextReceipt(invoice);
      const base64 = btoa(unescape(encodeURIComponent(text)));
      const rawbtUrl = `rawbt:base64,${base64}`;
      const canOpen = await Linking.canOpenURL(rawbtUrl);
      if (canOpen) {
        await Linking.openURL(rawbtUrl);
        return { success: true, method: 'rawbt' };
      }
    } catch (rawbtErr) {
      console.warn('RawBT not available, falling back to System Print:', rawbtErr);
    }
  }

  // Method 2: Expo Print (Native Android/iOS print dialog with 80mm layout)
  // This directs to Android Print Spooler which connects directly to paired Goojprt MTP-3B Bluetooth printer
  const printResult = await Print.printAsync({
    html,
    name: `Invoice_${invoice.invoice_number || 'POS'}`,
    orientation: 'portrait',
  });

  return { success: true, method: 'system', result: printResult };
};

/**
 * Print a test receipt to verify Goojprt MTP-3B connection
 */
export const printTestReceipt = async () => {
  const config = await getPrinterConfig();
  const html = generate80mmTestReceiptHtml(config);

  const printResult = await Print.printAsync({
    html,
    name: 'Goojprt_MTP3B_Test_Slip',
    orientation: 'portrait',
  });

  return { success: true, result: printResult };
};

/**
 * Helper to generate plain text format for RawBT or ESC/POS stream (48 columns for 80mm)
 */
const generateTextReceipt = (invoice) => {
  const line = '------------------------------------------------\n';
  const dline = '================================================\n';
  let out = '';
  out += '          BIOENHANCE ORGANIC PRODUCTS           \n';
  out += '             Matale, Sri Lanka                  \n';
  out += '             Tel: 066-2223456                   \n';
  out += line;
  out += `INV #: ${invoice.invoice_number || 'N/A'}\n`;
  out += `Date:  ${new Date().toLocaleDateString()}\n`;
  if (invoice.customer_name) out += `Cust:  ${invoice.customer_name}\n`;
  out += line;
  out += 'Description                  Qty   Price   Total\n';
  out += line;

  (invoice.items || []).forEach((item) => {
    const name = (item.product_name || 'Item').slice(0, 24).padEnd(25);
    const qty = String(item.quantity || 1).padStart(4);
    const price = String(item.unit_price || 0).padStart(8);
    const total = String(item.total_price || 0).padStart(9);
    out += `${name} ${qty} ${price} ${total}\n`;
  });

  out += line;
  out += `TOTAL AMOUNT:            LKR ${String(invoice.total_amount || 0).padStart(12)}\n`;
  out += `PAID AMOUNT:             LKR ${String(invoice.paid_amount || invoice.total_amount || 0).padStart(12)}\n`;
  out += dline;
  out += '       Thank you for your valuable order!       \n\n\n\n';
  return out;
};
