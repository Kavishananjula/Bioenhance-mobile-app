# 🚀 Guide Plan: Mobile APK එකේ Data Domain & Hosting නැතුව Admin Web එකට සම්බන්ධ කිරීම

> **ප්‍රශ්නය:** Domain එකක් සහ Paid Hosting එකක් නැතුව, Users ලාගේ Mobile APK එකෙන් එන Data (Sales, Invoices, Receipts, Stock) අපේ Web Admin Panel එකට ලැබිලා process වෙන විදිහට හදාගන්න පුළුවන්ද?
> 
> **පිළිතුර:** **ඔව්, අනිවාර්යයෙන්ම 100% පුළුවන්!** මෙයට වියදමක් නොයන (Free) ක්‍රම කිහිපයක්ම තියෙනවා.

---

## 1. මූලික ක්‍රියාකාරීත්වය (Architecture Overview)

පළමුව තේරුම් ගත යුතු ප්‍රධාන කරුණක් වන්නේ: **Mobile APK එක සෘජුවම Admin Web එකට කතා කරන්නේ නැත.**

```mermaid
graph LR
    subgraph Users in Field
        APK[📱 Sales Rep APK]
    end

    subgraph Internet Gateway
        Tunnel[🌐 Secure Tunnel / Public URL<br/>Cloudflare / Ngrok / Cloud]
    end

    subgraph Your Server / Local PC
        Backend[⚙️ Node.js API Server<br/>Port 5000]
        DB[(🗄️ MySQL Database<br/>Port 3306)]
        AdminWeb[💻 Admin Web Panel<br/>Port 3000]
    end

    APK -->|POST/GET Requests| Tunnel
    Tunnel -->|Port Forwarding / Tunnel| Backend
    Backend <--> DB
    AdminWeb <-->|Fetch Data & Realtime Socket| Backend
```

- **Mobile App (APK)** එකෙන් Data යවන්නේ Backend API (`http://localhost:5000/api`) එකටයි.
- **Backend API** එකෙන් ඒ Data MySQL (`bioenhance_db`) එකට Save කරනවා.
- **Admin Web Panel** එකෙන් එම Database එකෙන් Data අරගෙන Dashboard එකේ පෙන්නනවා (Realtime Socket.IO මගින්).
- එබැවින් අප කල යුත්තේ: **ඔබේ පරිගණකයේ දුවන Backend API (Port 5000) එක පිටත Users ලාගේ Phone වලට access කරන්න පුළුවන් Public URL එකක් බවට නොමිලේ පත් කිරීමයි.**

---

## 2. නොමිලේ කරගත හැකි හොඳම ක්‍රම 3 (Best 3 Free Methods)

### ක්‍රමය 1: Cloudflare Tunnel (cloudflared) — ⭐ **වඩාත්ම නිර්දේශිත ක්‍රමය (Most Recommended)**
ඔබේ පරිගණකය Server එකක් ලෙස තබාගෙන, Domain නැතුව, Router Port Forwarding නැතුව, 100% Free HTTPS URL එකක් ලබාගැනීමට ඇති සුපිරිම ක්‍රමයයි.
- **වියදම:** $0 (සම්පූර්ණයෙන්ම Free)
- **වාසි:** 
  - ස්ථාවරයි (Stable).
  - Android APK වලට අවශ්‍ය **HTTPS (SSL)** නොමිලේම ලැබෙනවා.
  - Ngrok වගේ Session Timeout වෙන්නේ නැහැ.
- **අවාසිය:** පරිගණකය සහ Internet On එකේ තියෙන්න ඕනේ.

---

### ක්‍රමය 2: Ngrok / LocalTunnel — ⚡ **ඉක්මන් පරීක්ෂාව සඳහා (Quick Testing)**
විනාඩි 2කින් ඕනෑම කෙනෙකුට ටෙස්ට් කර බැලීමට සුදුසුම ක්‍රමය.
- **වියදම:** $0 (Free plan)
- **විධාන (Command):** `ngrok http 5000`
- **ලැබෙන URL:** `https://xxxx-xx-xx.ngrok-free.app`
- **වාසි:** ක්ෂණිකවම වැඩ පටන් ගත හැක.
- **අවාසිය:** Free එකේ Session එක Restart කරද්දී URL එක වෙනස් වෙනවා (Mobile APK එකේ URL එක ආපහු Update කරන්න වෙනවා).

---

### ක්‍රමය 3: 100% Free Cloud Deployment — ☁️ **පරිගණකය 24/7 දමා තැබීමට නොහැකි නම්**
පරිගණකය දවස තිස්සේ On කර තබාගැනීමට නොහැකි නම්, Backend එක සහ Database එක Free Cloud Hosting වලට දැමිය හැක:
- **Frontend Admin Web:** [Vercel](https://vercel.com) (100% Free forever)
- **Backend Node.js API:** [Render](https://render.com) හෝ [Railway](https://railway.app) (Free Tier)
- **MySQL Database:** [Aiven](https://aiven.io) හෝ [TiDB Cloud](https://tidbcloud.com) (Free 5GB MySQL)
- **වාසි:** ඔබේ පරිගණකය Off කර තිබුණත් Users ලාට APK එක ඕනෑම වේලාවක භාවිතා කල හැක.

---

## 3. ක්‍රියාවට නංවන පියවරෙන් පියවර සැලැස්ම (Step-by-Step Implementation Guide)

පහත දැක්වෙන්නේ **Cloudflare Tunnel හෝ Ngrok** මගින් ඔබගේ Local Admin Panel එක APK එකට සම්බන්ධ කරන සරල පියවරයි:

### පියවර 1: Tunnel එකක් මගින් Backend API එක Public කිරීම

#### විකල්ප A: Ngrok භාවිතයෙන් (පහසුම ක්‍රමය)
1. [ngrok.com](https://ngrok.com) වෙතින් Free Account එකක් සාදා ngrok download කරගන්න.
2. Terminal එකේ පහත විධානය ධාවනය කරන්න:
   ```powershell
   ngrok http 5000
   ```
3. ඔබට ලැබෙනවා Public URL එකක්:
   `Forwarding: https://abc123-your-app.ngrok-free.app -> http://localhost:5000`

---

### පියවර 2: Mobile App එකේ API URL එක මාරු කිරීම

`BioEnhanceApp` එකේ backend URL එක සකස් කර ඇති configuration file එක (හෝ `.env` file එක) සොයාගෙන Localhost වෙනුවට Tunnel URL එක ලබාදෙන්න:

```javascript
// src/api/client.js හෝ config.js
// පැරණි එක:
// export const API_BASE_URL = 'http://localhost:5000/api';

// අලුත් Tunnel URL එක:
export const API_BASE_URL = 'https://abc123-your-app.ngrok-free.app/api';
export const SOCKET_URL = 'https://abc123-your-app.ngrok-free.app';
```

---

### පියවර 3: Android Network Security සැකසීම (APK එක හදද්දී)

Android 9 (Pie) සිට සාමාන්‍ය HTTP traffic ආරක්ෂක හේතු මත block කරයි. Tunnel එකෙන් ලැබෙන `https://` භාවිතා කරන්නේ නම් ගැටලුවක් නැත.
නමුත් කිසියම් අවස්ථාවක Local IP / HTTP භාවිතා කරන්නේ නම්, `android/app/src/main/AndroidManifest.xml` හි පහත පරිදි `usesCleartextTraffic` ඇති බව තහවුරු කරගන්න:

```xml
<application
  ...
  android:usesCleartextTraffic="true">
```

---

### පියවර 4: Mobile APK එක Build කිරීම

Expo හෝ React Native මගින් Production APK එක Release කර Users ලාට ලබාදෙන්න:
```powershell
# EAS Build මගින් APK එක build කිරීම:
eas build -p android --profile preview
```
හෝ local build:
```powershell
cd android
./gradlew assembleRelease
```

---

### පියවර 5: Admin Web එකේ Data ලැබීම තහවුරු කරගැනීම

1. පරිගණකයේ **MySQL (XAMPP)** සහ **Node Backend (Port 5000)** දුවන්න.
2. Tunnel එක (`cloudflared` හෝ `ngrok`) Run කර තබන්න.
3. Browser එකෙන් `http://localhost:3000` (Admin Panel) විවෘත කරන්න.
4. User කෙනෙක් Mobile APK එකෙන් Sales එකක්, Receipt එකක් හෝ Invoice එකක් Submit කළ සැණින්:
   - Tunnel හරහා Data Backend එකට පැමිණේ.
   - MySQL හි Save වේ.
   - Admin Web Dashboard එකේ Real-time update වේ.

---

## 4. නිර්දේශිත අවසාන විසඳුම (Summary & Recommendation)

| අවශ්‍යතාවය | සුදුසුම ක්‍රමය | වියදම |
| :--- | :--- | :--- |
| **Testing / ඩෙමෝ එකක් පෙන්වීමට** | **Ngrok** | **$0** (Free) |
| **ඔබේ PC එකේ දුවන Admin Panel එක දිගටම පාවිච්චි කිරීමට** | **Cloudflare Tunnel** | **$0** (Free, ස්ථාවරයි) |
| **PC එක දවස තිස්සේ On නොකර 24/7 Run කිරීමට** | **Render (Backend) + Vercel (Admin Web) + TiDB/Aiven (MySQL)** | **$0** (Free Tier) |
