# -*- coding: utf-8 -*-
import io
import os
import base64
import subprocess
import qrcode
from PIL import Image

spice_catalog = [
    {
        'name': 'අමු තුනපහ',
        'en_name': 'Raw Curry Powder',
        'code': 'AMU-THUNA',
        'category': 'කුළුබඩු මිශ්‍රණ',
        'color': '#2E7D32',
        'prices': {50: 160, 100: 300, 250: 700, 500: 1350, 1000: 2600}
    },
    {
        'name': 'බැදපු තුනපහ',
        'en_name': 'Roasted Curry Powder',
        'code': 'BADAPU-THUNA',
        'category': 'කුළුබඩු මිශ්‍රණ',
        'color': '#8D6E63',
        'prices': {50: 170, 100: 320, 250: 750, 500: 1450, 1000: 2800}
    },
    {
        'name': 'කළු කුඩු',
        'en_name': 'Black Curry Powder',
        'code': 'KALU-KUDU',
        'category': 'කුළුබඩු මිශ්‍රණ',
        'color': '#374151',
        'prices': {50: 180, 100: 340, 250: 800, 500: 1550, 1000: 3000}
    },
    {
        'name': 'කෑලි මිරිස්',
        'en_name': 'Chilli Pieces (Crushed)',
        'code': 'KAELI-MIRIS',
        'category': 'මිරිස් වර්ග',
        'color': '#DC2626',
        'prices': {50: 180, 100: 350, 250: 820, 500: 1600, 1000: 3100}
    },
    {
        'name': 'අබ කුඩු',
        'en_name': 'Mustard Powder',
        'code': 'ABA-KUDU',
        'category': 'තනි කුළුබඩු',
        'color': '#D97706',
        'prices': {50: 150, 100: 280, 250: 650, 500: 1250, 1000: 2400}
    },
    {
        'name': 'ගම්මිරිස් කුඩු',
        'en_name': 'Black Pepper Powder',
        'code': 'GAMMIRIS-KUDU',
        'category': 'තනි කුළුබඩු',
        'color': '#1F2937',
        'prices': {50: 290, 100: 550, 250: 1300, 500: 2500, 1000: 4900}
    },
    {
        'name': 'කොත්තමල්ලි කුඩු',
        'en_name': 'Coriander Powder',
        'code': 'KOTHAMALLI-KUDU',
        'category': 'තනි කුළුබඩු',
        'color': '#059669',
        'prices': {50: 140, 100: 260, 250: 600, 500: 1150, 1000: 2200}
    },
    {
        'name': 'කහ කුඩු',
        'en_name': 'Turmeric Powder',
        'code': 'KAHA-KUDU',
        'category': 'තනි කුළුබඩු',
        'color': '#EA580C',
        'prices': {50: 240, 100: 450, 250: 950, 500: 1850, 1000: 3600}
    },
    {
        'name': 'මිරිස් කුඩු',
        'en_name': 'Chilli Powder',
        'code': 'MIRIS-KUDU',
        'category': 'මිරිස් වර්ග',
        'color': '#B91C1C',
        'prices': {50: 210, 100: 400, 250: 950, 500: 1850, 1000: 2500}
    },
    {
        'name': 'කලු අබ',
        'en_name': 'Black Mustard Seeds',
        'code': 'KALU-ABA',
        'category': 'තනි කුළුබඩු',
        'color': '#4B5563',
        'prices': {50: 130, 100: 240, 250: 550, 500: 1050, 1000: 2000}
    },
]

weight_tiers = [
    {'grams': 50, 'label': '50g'},
    {'grams': 100, 'label': '100g'},
    {'grams': 250, 'label': '250g'},
    {'grams': 500, 'label': '500g'},
    {'grams': 1000, 'label': '1kg'},
]

def generate_qr_b64(text):
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(text)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    return base64.b64encode(buffered.getvalue()).decode('utf-8')

def build_catalog_html():
    # Read logo if exists
    logo_b64 = ""
    logo_path = 'src/assets/images/logo.png'
    if os.path.exists(logo_path):
        with open(logo_path, 'rb') as f:
            logo_b64 = base64.b64encode(f.read()).decode('utf-8')

    html_cards = []
    item_counter = 1

    for spice in spice_catalog:
        spice_header = f"""
        <div class="spice-section-header" style="border-left-color: {spice['color']};">
            <div class="spice-header-title">{spice['name']} <span class="en-sub">({spice['en_name']})</span></div>
            <div class="spice-header-meta">
                <span class="cat-pill">{spice['category']}</span>
                <span class="variant-pill">5 බර ප්‍රමාණ (50g, 100g, 250g, 500g, 1kg)</span>
            </div>
        </div>
        """
        html_cards.append(spice_header)
        html_cards.append('<div class="spice-grid">')

        for tier in weight_tiers:
            qr_value = f"BIO-{spice['name']} {tier['label']}-{str(item_counter).zfill(3)}"
            barcode_val = f"47900{str(item_counter).zfill(5)}"
            price_val = spice['prices'].get(tier['grams'], 100)
            qr_img_data = generate_qr_b64(qr_value)

            card_html = f"""
            <div class="qr-item-card">
                <div class="card-top-row">
                    <span class="weight-badge">{tier['label']}</span>
                    <span class="card-id">#{str(item_counter).zfill(3)}</span>
                </div>
                <div class="item-name">{spice['name']}</div>
                <div class="item-en">{spice['en_name']} ({tier['label']})</div>
                <div class="qr-container">
                    <img src="data:image/png;base64,{qr_img_data}" alt="{qr_value}" />
                </div>
                <div class="price-box">
                    <span class="cur">Rs.</span>
                    <span class="val">{price_val:,.2f}</span>
                </div>
                <div class="code-box">
                    <span class="code-label">QR CODE:</span>
                    <span class="code-val">{qr_value}</span>
                </div>
                <div class="barcode-box">
                    <span>Barcode: {barcode_val}</span>
                </div>
            </div>
            """
            html_cards.append(card_html)
            item_counter += 1

        html_cards.append('</div>')

    cards_joined = "\n".join(html_cards)

    full_html = f"""<!DOCTYPE html>
<html lang="si">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BioEnhance™ — නිල නිෂ්පාදන QR කේත නාමාවලිය (50 Products Catalog)</title>
    <style>
        @page {{
            size: A4 portrait;
            margin: 10mm 8mm 12mm 8mm;
            @bottom-right {{
                content: counter(page) " / " counter(pages);
            }}
        }}
        * {{
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'Noto Sans Sinhala', Arial, sans-serif;
        }}
        body {{
            background: #F8FAFC;
            color: #0F172A;
            padding: 16px;
            font-size: 13px;
        }}
        .catalog-container {{
            max-width: 1100px;
            margin: 0 auto;
        }}
        .catalog-header {{
            background: #FFFFFF;
            border-radius: 14px;
            padding: 18px 24px;
            margin-bottom: 20px;
            border: 1px solid #E2E8F0;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
        }}
        .header-left {{
            display: flex;
            align-items: center;
            gap: 16px;
        }}
        .header-logo {{
            width: 70px;
            height: 70px;
            object-fit: contain;
            border-radius: 12px;
            border: 1px solid #E2E8F0;
            padding: 4px;
            background: #FFFFFF;
        }}
        .header-title-box h1 {{
            color: #15803D;
            font-size: 24px;
            font-weight: 900;
            letter-spacing: -0.5px;
            display: flex;
            align-items: center;
            gap: 8px;
        }}
        .header-title-box p {{
            color: #475569;
            font-size: 13px;
            margin-top: 3px;
            line-height: 1.4;
        }}
        .header-badge {{
            background: #DCFCE7;
            color: #166534;
            font-weight: 800;
            font-size: 12px;
            padding: 6px 14px;
            border-radius: 20px;
            border: 1px solid #BBF7D0;
            white-space: nowrap;
        }}
        .instructions-bar {{
            background: #F0FDF4;
            border: 1px solid #BBF7D0;
            border-radius: 10px;
            padding: 12px 18px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            font-size: 12.5px;
            color: #166534;
        }}
        .instructions-bar strong {{
            color: #15803D;
        }}
        .print-btn {{
            background: #15803D;
            color: #FFFFFF;
            border: none;
            padding: 8px 18px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 12px;
            cursor: pointer;
            box-shadow: 0 2px 6px rgba(21, 128, 61, 0.2);
            transition: all 0.2s;
        }}
        .print-btn:hover {{
            background: #166534;
        }}
        .spice-section-header {{
            background: #FFFFFF;
            border-left: 6px solid #15803D;
            border-radius: 8px;
            padding: 10px 16px;
            margin-top: 18px;
            margin-bottom: 12px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-top: 1px solid #E2E8F0;
            border-right: 1px solid #E2E8F0;
            border-bottom: 1px solid #E2E8F0;
            page-break-after: avoid;
        }}
        .spice-header-title {{
            font-size: 17px;
            font-weight: 900;
            color: #0F172A;
        }}
        .en-sub {{
            font-size: 13px;
            font-weight: 600;
            color: #64748B;
            margin-left: 6px;
        }}
        .spice-header-meta {{
            display: flex;
            gap: 8px;
        }}
        .cat-pill {{
            background: #F1F5F9;
            color: #475569;
            font-size: 11px;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 6px;
        }}
        .variant-pill {{
            background: #EFF6FF;
            color: #1D4ED8;
            font-size: 11px;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 6px;
        }}
        .spice-grid {{
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 10px;
            margin-bottom: 16px;
            page-break-inside: avoid;
        }}
        .qr-item-card {{
            background: #FFFFFF;
            border: 1.5px solid #E2E8F0;
            border-radius: 12px;
            padding: 12px 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
            page-break-inside: avoid;
            transition: transform 0.15s, border-color 0.15s;
        }}
        .qr-item-card:hover {{
            border-color: #15803D;
            transform: translateY(-2px);
            box-shadow: 0 6px 12px rgba(21, 128, 61, 0.1);
        }}
        .card-top-row {{
            width: 100%;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 6px;
        }}
        .weight-badge {{
            background: #15803D;
            color: #FFFFFF;
            font-size: 11px;
            font-weight: 900;
            padding: 2px 8px;
            border-radius: 6px;
            letter-spacing: 0.3px;
        }}
        .card-id {{
            font-size: 10px;
            font-weight: 800;
            color: #94A3B8;
        }}
        .item-name {{
            font-size: 14px;
            font-weight: 900;
            color: #0F172A;
            margin-top: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
        }}
        .item-en {{
            font-size: 10px;
            font-weight: 600;
            color: #64748B;
            margin-bottom: 6px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
        }}
        .qr-container {{
            background: #FFFFFF;
            border: 1px dashed #CBD5E1;
            border-radius: 8px;
            padding: 6px;
            margin-bottom: 6px;
            display: flex;
            justify-content: center;
            align-items: center;
            width: 100%;
        }}
        .qr-container img {{
            width: 120px;
            height: 120px;
            display: block;
            image-rendering: pixelated;
        }}
        .price-box {{
            margin-bottom: 6px;
            display: flex;
            align-items: baseline;
            justify-content: center;
            gap: 2px;
        }}
        .price-box .cur {{
            font-size: 10px;
            font-weight: 700;
            color: #15803D;
        }}
        .price-box .val {{
            font-size: 15px;
            font-weight: 900;
            color: #15803D;
        }}
        .code-box {{
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            padding: 4px;
            width: 100%;
            margin-bottom: 4px;
        }}
        .code-label {{
            display: block;
            font-size: 8px;
            font-weight: 800;
            color: #64748B;
        }}
        .code-val {{
            display: block;
            font-family: 'Consolas', 'Courier New', monospace;
            font-size: 9px;
            font-weight: 800;
            color: #0F172A;
            word-break: break-all;
        }}
        .barcode-box {{
            font-family: 'Consolas', 'Courier New', monospace;
            font-size: 8.5px;
            font-weight: 700;
            color: #64748B;
        }}

        @media print {{
            body {{
                background: #FFFFFF;
                padding: 0;
            }}
            .instructions-bar, .print-btn {{
                display: none;
            }}
            .catalog-header {{
                box-shadow: none;
                border: 1px solid #CBD5E1;
                margin-bottom: 12px;
                padding: 12px 16px;
            }}
            .header-logo {{
                width: 50px;
                height: 50px;
            }}
            .header-title-box h1 {{
                font-size: 18px;
            }}
            .spice-section-header {{
                margin-top: 10px;
                margin-bottom: 8px;
                padding: 6px 12px;
                box-shadow: none;
            }}
            .spice-grid {{
                gap: 8px;
                margin-bottom: 10px;
            }}
            .qr-item-card {{
                box-shadow: none;
                border: 1px solid #94A3B8;
                padding: 8px 6px;
            }}
            .qr-container {{
                padding: 4px;
            }}
            .qr-container img {{
                width: 105px;
                height: 105px;
            }}
            .item-name {{
                font-size: 12px;
            }}
            .price-box .val {{
                font-size: 13px;
            }}
            .spice-section-header, .spice-grid {{
                page-break-inside: avoid;
            }}
        }}
    </style>
</head>
<body>
    <div class="catalog-container">
        <!-- Header -->
        <div class="catalog-header">
            <div class="header-left">
                {f'<img class="header-logo" src="data:image/png;base64,{logo_b64}" alt="BioEnhance" />' if logo_b64 else ''}
                <div class="header-title-box">
                    <h1>BioEnhance™ — නිල නිෂ්පාදන QR නාමාවලිය</h1>
                    <p>Official 50-Item Spice Products Catalog • 100% Offline POS & Barcode Sheet</p>
                </div>
            </div>
            <div class="header-badge">50 Products • 10 Spices</div>
        </div>

        <!-- Instructions -->
        <div class="instructions-bar">
            <div>
                📸 <strong>භාවිතා කරන ආකාරය:</strong> BioEnhance Mobile App එකේ <strong>Cart / Scan Tab</strong> එක විවෘත කර කැමරාව මෙම QR වෙත යොමු කරන්න. භාණ්ඩය, නම සහ මිල සමඟ ක්ෂණිකව බිල්පතට එක්වේ.
            </div>
            <button class="print-btn" onclick="window.print()">🖨️ Print / Save PDF</button>
        </div>

        <!-- All 50 QR Cards Grouped by 10 Spices -->
        {cards_joined}
    </div>
</body>
</html>
"""
    return full_html

def main():
    print("Generating 50 product QR codes and building HTML catalog...")
    html_content = build_catalog_html()
    
    html_out_path = 'BioEnhance_Product_QR_Catalog.html'
    with open(html_out_path, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"Saved HTML to {html_out_path}")

    # Also update test_product_qrs.html for compatibility
    with open('test_product_qrs.html', 'w', encoding='utf-8') as f:
        f.write(html_content)
    print("Updated test_product_qrs.html")

    # Generate PDF via Chrome / Edge Headless
    pdf_out_path = os.path.abspath('BioEnhance_Product_QR_Codes.pdf')
    pdf_catalog_path = os.path.abspath('BioEnhance_Product_QR_Catalog.pdf')
    abs_html = os.path.abspath(html_out_path)

    browser_paths = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]

    selected_browser = None
    for bp in browser_paths:
        if os.path.exists(bp):
            selected_browser = bp
            break

    if selected_browser:
        print(f"Compiling PDF using {selected_browser}...")
        cmd = [
            selected_browser,
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            f"--print-to-pdf={pdf_out_path}",
            abs_html
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        print("PDF compilation return code:", result.returncode)

        # Also copy to BioEnhance_Product_QR_Catalog.pdf
        if os.path.exists(pdf_out_path):
            with open(pdf_out_path, 'rb') as f_src, open(pdf_catalog_path, 'wb') as f_dst:
                f_dst.write(f_src.read())
            print(f"Generated PDF: {pdf_out_path} ({os.path.getsize(pdf_out_path)} bytes)")
            print(f"Generated PDF: {pdf_catalog_path} ({os.path.getsize(pdf_catalog_path)} bytes)")
    else:
        print("No headless browser found to print PDF directly.")

if __name__ == '__main__':
    main()
