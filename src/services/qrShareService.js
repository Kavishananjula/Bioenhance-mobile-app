import { Share, Linking, Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import qrcode from '../utils/qrcode';
import { formatCurrency, formatWeight } from '../utils/helpers';

/**
 * Generates an SVG string representation of the QR code for embedding in HTML/PDF
 */
export function getQRCodeSvgString(value, cellSize = 5, margin = 10) {
  try {
    const qr = qrcode(0, 'M');
    qr.addData(String(value));
    qr.make();
    return qr.createSvgTag(cellSize, margin);
  } catch (err) {
    console.error('getQRCodeSvgString error:', err);
    return '';
  }
}

/**
 * Creates an elegant printable sticker/card HTML for a product QR code
 */
export function generateProductQRHtml(product) {
  const qrSvg = getQRCodeSvgString(product.qr_code || 'BIO-UNKNOWN', 6, 8);
  const formattedPrice = formatCurrency(product.selling_price || 0);
  const formattedWeight = formatWeight(product.weight_grams || 0);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${product.name} - QR Code</title>
  <style>
    @page {
      size: 80mm 110mm;
      margin: 0;
    }
    body {
      margin: 0;
      padding: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: #ffffff;
      color: #111827;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      box-sizing: border-box;
    }
    .sticker {
      width: 100%;
      max-width: 290px;
      border: 2px dashed #059669;
      border-radius: 16px;
      padding: 18px 14px;
      text-align: center;
      background: #ffffff;
      box-sizing: border-box;
    }
    .header-logo {
      font-size: 14px;
      font-weight: 900;
      color: #059669;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .sub-brand {
      font-size: 10px;
      color: #6B7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 12px;
    }
    .product-title {
      font-size: 16px;
      font-weight: 800;
      color: #111827;
      line-height: 1.25;
      margin-bottom: 6px;
      word-break: break-word;
    }
    .product-meta {
      font-size: 13px;
      font-weight: 700;
      color: #059669;
      margin-bottom: 12px;
    }
    .qr-container {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 10px;
      background: #F9FAFB;
      border: 1px solid #E5E7EB;
      border-radius: 12px;
      margin: 0 auto 10px auto;
      width: fit-content;
    }
    .qr-container svg {
      width: 160px;
      height: 160px;
      display: block;
    }
    .qr-text-badge {
      display: inline-block;
      font-family: 'Courier New', Courier, monospace;
      font-size: 13px;
      font-weight: 800;
      background: #E5E7EB;
      color: #1F2937;
      padding: 4px 12px;
      border-radius: 6px;
      letter-spacing: 1.5px;
      margin-bottom: 8px;
    }
    .footer-note {
      font-size: 9px;
      color: #9CA3AF;
      margin-top: 4px;
    }
  </style>
</head>
<body>
  <div class="sticker">
    <div class="header-logo">🌱 BIOENHANCE ORGANICS</div>
    <div class="sub-brand">Official Product QR Label</div>
    
    <div class="product-title">${product.name}</div>
    <div class="product-meta">${formattedWeight} • ${formattedPrice}</div>
    
    <div class="qr-container">
      ${qrSvg}
    </div>
    
    <div>
      <span class="qr-text-badge">${product.qr_code || 'NO-QR'}</span>
    </div>
    <div class="footer-note">Scan via BioEnhance Mobile POS</div>
  </div>
</body>
</html>
  `;
}

/**
 * Shares the product QR as a printable PDF / sticker image via system share (WhatsApp, etc.)
 */
export async function shareProductQRPdf(product) {
  try {
    const html = generateProductQRHtml(product);
    const { uri } = await Print.printToFileAsync({
      html,
      width: 320,
      height: 440,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Share ${product.name} QR Code`,
        UTI: 'com.adobe.pdf',
      });
      return { success: true };
    } else {
      throw new Error('Sharing is not available on this device');
    }
  } catch (err) {
    console.error('shareProductQRPdf error:', err);
    throw err;
  }
}

/**
 * Shares the product details and QR string via native text share (WhatsApp, SMS, etc.)
 */
export async function shareProductQRText(product) {
  try {
    const formattedPrice = formatCurrency(product.selling_price || 0);
    const formattedWeight = formatWeight(product.weight_grams || 0);
    
    const message = `🌱 *BioEnhance Organics - Product QR*\n\n` +
      `📦 *Product:* ${product.name}\n` +
      `⚖️ *Weight:* ${formattedWeight}\n` +
      `💰 *Price:* ${formattedPrice}\n` +
      `🏷️ *QR Code:* ${product.qr_code || 'N/A'}\n\n` +
      `Scan this code in BioEnhance POS for instant billing and inventory management.`;

    await Share.share({
      title: `${product.name} - QR Code`,
      message,
    });
    return { success: true };
  } catch (err) {
    console.error('shareProductQRText error:', err);
    throw err;
  }
}

/**
 * Direct WhatsApp text share if WhatsApp is installed
 */
export async function shareToWhatsAppDirect(product) {
  try {
    const formattedPrice = formatCurrency(product.selling_price || 0);
    const formattedWeight = formatWeight(product.weight_grams || 0);

    const message = `🌱 *BioEnhance Organics - Product QR*\n\n` +
      `📦 *Product:* ${product.name}\n` +
      `⚖️ *Weight:* ${formattedWeight}\n` +
      `💰 *Price:* ${formattedPrice}\n` +
      `🏷️ *QR Code:* ${product.qr_code || 'N/A'}\n\n` +
      `Scan this code in BioEnhance POS for instant billing.`;

    const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      // Fallback to regular Share
      await Share.share({ title: product.name, message });
    }
    return { success: true };
  } catch (err) {
    console.error('shareToWhatsAppDirect error:', err);
    return shareProductQRText(product);
  }
}
