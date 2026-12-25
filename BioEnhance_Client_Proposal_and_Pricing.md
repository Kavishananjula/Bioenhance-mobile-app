# 📦 BioEnhance™ — Smart Distribution & Field Sales ERP System
### Business Proposal, Complete Feature Specifications & Quotation Guide

---

## 1. Executive Summary (පද්ධති හැඳින්වීම)

**BioEnhance™** යනු ශ්‍රී ලංකාවේ බෙදාහැරීම් (Distribution), ක්ෂේත්‍ර විකිණුම් (Van Sales / Field Sales), සහ තොග කළමනාකරණය (Inventory & Warehouse) සඳහාම විශේෂයෙන් නිර්මාණය කරන ලද නවීන **Enterprise-Grade Mobile POS සහ Management ERP** පද්ධතියකි.

මෙම පද්ධතිය ග්‍රාමීය හා සංඥා (Internet signal) අඩු ප්‍රදේශවල පවා කිසිදු බාධාවකින් තොරව ක්‍රියාත්මක වන **Offline-First SQLite Architecture** එකකින් සමන්විත වන අතර, මුදල් වංචා සම්පූර්ණයෙන්ම වළක්වන **CDM Banking Slip OCR Parser** තාක්ෂණයෙන් සහ **Bluetooth Thermal Printing** පහසුකමෙන් සමන්විත වේ.

---

## 2. Full System Modules & Features (පද්ධතියේ සම්පූර්ණ අංග ලක්ෂණ)

### 📱 Module 1: Van Sale & Field Rep Mobile POS (ක්ෂේත්‍ර විකිණුම් යෙදුම)
* **100% Offline-First Architecture**: අන්තර්ජාල සංඥා නැති ප්‍රදේශවල පවා සාමාන්‍ය පරිදි බිල්පත් නිකුත් කිරීම.
* **Instant Camera QR Scanner**: කැමරාව මගින් තත්පරයකටත් අඩු කාලයකදී නිෂ්පාදන ස්කෑන් කර බිලට එකතු කිරීම.
* **Bluetooth Thermal Printer Integration**: 58mm / 80mm ඕනෑම Portable Bluetooth Thermal Printer එකකින් ක්ෂණිකව රිසිට්පත් මුද්‍රණය.
* **Multi-Payment Modes**: මුදල් (Cash), බැංකු තැන්පතු (Bank Transfer/CDM), සහ අර්ධ ගෙවීම් (Partial Payments).
* **Flexible Discounts & Dues**: ප්‍රතිශත (%) හෝ ස්ථාවර මුදල් වට්ටම් ලබාදීම සහ පාරිභෝගික ණය (Customer Due Amount) නිවැරදිව කළමනාකරණය.
* **Customer CRM**: සාප්පු සහ පාරිභෝගික නාමාවලිය, දුරකථන අංක, ලිපින, සහ ණය ඉතිහාසය.

---

### 📦 Module 2: QR Inventory & Weight Variant Tracking (තොග සහ බර කළමනාකරණය)
* **Multi-Weight Variant Support**: එකම භාණ්ඩය විවිධ බර ප්‍රමාණවලින් (100g, 250g, 500g, 1kg) වෙන් වෙන්ව තොග පාලනය.
* **Automated Stock Deduction**: බිලක් නිකුත් වූ සැනින් අදාළ පැකට් සහ ග්‍රෑම් ප්‍රමාණය තොගයෙන් ස්වයංක්‍රීයව අඩු වීම.
* **Batch Number Tracking**: කල් ඉකුත්වීමේ සහ නිෂ්පාදන Batch අංක නිරීක්ෂණය.
* **Admin Stock Restocking**: ප්‍රධාන ගබඩාවෙන් Rep ගේ වාහනයට හෝ ශාඛාවට තොග ලබාදීම (Restock log).
* **Damaged Item Reporting**: ක්ෂේත්‍රයේදී හානිවන පැකට් (Damaged Packets) ග්‍රෑම් සහ පැකට් ගණන අනුව වාර්තා කිරීම.

---

### 🏦 Module 3: CDM Slip OCR & Banking Reconciliation (බැංකු තැන්පතු සහ මුදල් ගැලපීම)
* **Automated CDM Slip Scanner**: Rep විසින් බැංකුවට (Commercial, Sampath, BOC ආදී) මුදල් තැන්පත් කළ CDM රිසිට්පත කැමරාවෙන් Scan කළ විට මුදල, දිනය, Reference Number එක ස්වයංක්‍රීයව හඳුනාගැනීම.
* **Live Due vs Deposited Matching**:
  $$\text{Due Amount} = \text{Cash Collected} - \text{CDM Deposited}$$
* **Zero Cash Leakage**: Rep සතුව ඇති මුදල් සහ බැංකුවට දැමූ මුදල් අතර කිසිදු මුදල් වංචාවක් සිදුවීමට ඉඩ නොතබන ස්වයංක්‍රීය හිඟ මුදල් (Due) ගණනය.
* **Digital Slip Archive**: සියලුම බැංකු රිසිට්පත් ඡායාරූප සමඟ ඕනෑම වේලාවක විගණනය සඳහා සුරැකී පැවතීම.

---

### 📊 Module 4: Executive Business Analytics & Reports (ව්‍යාපාරික වාර්තා)
* **Daily / Weekly / Monthly Reports**: දිනපතා, සතිපතා සහ මාසික අලෙවි වාර්තා, එකතු වූ මුදල් සහ බැංකු තැන්පතු සාරාංශ.
* **Product-Wise Breakdown**: කුමන භාණ්ඩයෙන් කොපමණ ප්‍රමාණයක් (pcs) සහ කොපමණ ආදායමක් (LKR) ලැබුණේද යන්න පැහැදිලි ලැයිස්තුව.
* **Daily Sales History**: පෙර දිනවල විකිණුම් අඛණ්ඩව දිනය අනුව (Today, Yesterday, Historic dates) සසඳා බැලීම.
* **Invoices Audit Trail**: නිකුත් කරන ලද සියලුම බිල්පත් වල තත්ත්වය (Paid, Partial, Due).

---

### 🔒 Module 5: Admin Control & Role-Based Security (පරිපාලන පාලනය)
* **Role-Based Permissions**: Admin (පරිපාලක) සහ Sales Rep (විකිණුම් නියෝජිත) සඳහා වෙන වෙනම ආරක්ෂිත පිවිසුම්.
* **Data Privacy**: Reps ලාට පෙනෙන්නේ ඔවුන්ගේ විකිණුම් පමණක් වන අතර Admin හට සියලු දෙනාගේම දත්ත පාලනය කළ හැක.
* **Offline Backup & Restore**: දත්ත අස්ථානගත වීම වැළැක්වීමට දේශීය Backup පහසුකම.

---

## 3. Client Quotation & Fair Pricing Packages (මිල ගණන් යෝජනාවලිය)

ශ්‍රී ලංකාවේ වර්තමාන මෘදුකාංග වෙළඳපොළ මිල ගණන් සහ මෙම පද්ධතියේ ඇති සුවිශේෂී වටිනාකම අනුව Client කෙනෙකුට ලබාදිය හැකි **සාධාරණ සහ ලාභදායී මිල පැකේජ 3ක්** පහත දැක්වේ:

| Package | විස්තරය | නිර්දේශිත මිල (LKR) |
| :--- | :--- | :--- |
| **Package 1: Standard Standalone (එක් වාහනයක් / Single Rep)** | • Mobile POS App (Full Offline)<br>• QR Catalog & Stock Management<br>• ESC/POS Thermal Printing Setup<br>• Daily/Weekly/Monthly Reports<br>• CDM Slip Verification<br>• Full Lifetime License (1 Phone) | **`LKR 185,000`** <br>*(Range: LKR 160,000 – 220,000)* |
| **Package 2: Professional Enterprise (Multi-Van Distribution)** ⭐ *(Best Seller)* | • 1 Admin Control Dashboard<br>• Up to 3 - 5 Sales Rep Mobile APKs<br>• Advanced Weight Variants Tracking<br>• Comprehensive CDM Banking Audit<br>• Custom Client Company Logo & Branding<br>• Staff Training & Deployment Assistance | **`LKR 350,000`** <br>*(Range: LKR 300,000 – 425,000)* |
| **Package 3: SaaS / Monthly Subscription (මසකට කුලියට දීම)** | • Initial Setup & Customization Fee: **`LKR 50,000`** (One-time)<br>• Monthly Fee: **`LKR 4,500`** per Rep / Month<br>• Free Updates & Ongoing Technical Support | **`LKR 50,000`** (Setup) + <br>**`LKR 4,500 / month / rep`** |

---

## 4. Annual Maintenance & Support (වාර්ෂික නඩත්තු ගිවිසුම - AMC)
* One-time Package එකක් මිලදී ගන්නා Client කෙනෙකුගෙන් දෙවන වසරේ සිට:
  * **AMC ගාස්තුව**: System මුදලින් **15% – 20%** (වසරකට **`LKR 35,000 – 50,000`**).
  * ඇතුළත් සේවාවන්: දත්ත සමුදාය සුරක්ෂිත කිරීම (Backup), OS update ගැළපීම්, සහ තාක්ෂණික දෝෂ නිරාකරණය.

---

## 5. Client හට මෙම මුදල සාධාරණ වන හේතු (Business ROI Justification)

1. **මුදල් වංචා වැළැක්වීම (Zero Cash Leakage)**: Rep දිනකට එකතු කරන මුදල් සහ CDM එකට දමන මුදල් අතර රුපියලේ සිට වෙනස Live පෙන්නුම් කරන බැවින් මසකට සිදුවිය හැකි දහස් ගණනක මුදල් අලාභ සම්පූර්ණයෙන්ම නතර වේ.
2. **කාලය ඉතිරි වීම (Saves 2-3 Hours Daily)**: හවසට සාප්පුවට හෝ කාර්යාලයට පැමිණ බිල්පත් ගණන් කිරීම, පැකට් ගණන් කිරීම වෙනුවට තත්පරයකින් End-of-Day Summary එක ලැබේ.
3. **විකිණුම් කාර්යක්ෂමතාව (Faster Van Sales)**: QR scan මගින් තත්පර 10කින් බිලක් දමා print කර දිය හැකි බැවින් දිනකට ආවරණය කළ හැකි කඩ සාප්පු ගණන 30% කින් පමණ ඉහළ යයි.
4. **Internet නොමැතිව ක්‍රියා කිරීම**: ලංකාවේ දුෂ්කර පළාත්වල පවා බිල් දැමීමට හැකිවීම.

---

*Prepared for Client Presentation*  
*BioEnhance Systems 2026*
