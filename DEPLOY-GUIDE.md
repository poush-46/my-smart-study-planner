# My Smart Study Planner — Deploy Guide (website ko live karke student ko kaise dein)

> **Pehle ye samjho:** Arena ki live preview link (port 8003 wali) sirf temporary demo hai —
> ye permanent website nahi hai. Student ko dene ke liye is project ko kisi hosting par
> deploy karna padega. Neeche 3 asan options hain. Zip file (`my-smart-study-planner-deploy.zip`)
> mein saari files ready hain: `index.html`, `server.mjs`, `package.json`, `.env.example`, `README.md`.

## Package mein kya-kya hai

| File | Kaam |
|---|---|
| `index.html` | Poori website (ek hi file) |
| `server.mjs` | Chhota Node server — sign-in + cloud data save (koi dependency nahi) |
| `package.json` | Hosting ko start command batata hai (`node server.mjs`) |
| `.env.example` | Google Client ID ki format |
| `data/store.json` | **Sab accounts ka data yahin save hota hai** — iska backup lete raho |

> ⚠️ Sirf `index.html` ko kahin daal dene se kaam nahi chalega — sign-in aur cloud saving ke
> liye `server.mjs` bhi saath deploy hota hai. Isiliye Netlify/Vercel-type static hosting par
> ye project seedha nahi chalega; neeche wale Node-capable options use karo.

---

## Option A — FREE par live karo (Render, ~10 minute) ⭐ sabse asan

### Part 1: GitHub par files daalo (ek hi baar, 3 minute)
1. [github.com](https://github.com) par free account banao — “Continue with Google” se bhi ban jayega.
2. Upar-right **+** → **New repository**. Naam: `my-smart-study-planner`, **Public** select karke **Create repository**.
3. Beech mein diye **“uploading an existing file”** link par click karo → zip (`my-smart-study-planner-deploy.zip`) extract karke uski files drag-drop kar do: `index.html`, `server.mjs`, `package.json`, `render.yaml`, `.env.example`, `README.md`, `DEPLOY-GUIDE.md` (chaaho to khaali `data/.gitkeep` bhi — server data folder khud bana leta hai). **`data/store.json` upload MAT karna** (wo purana/demo data hai, clean start chahiye).
4. Neeche **Commit changes**. Ho gaya — ab tumhara code GitHub par hai.

### Part 2: Render par website banao (5 minute)
1. [render.com](https://render.com) par bhi free account banao (GitHub se login kar sakte ho).
2. Dashboard par upar-right **+ New** → **Web Service**.
3. Repo list mein `my-smart-study-planner` select karke **Connect**. (Pehli baar Render GitHub ko access mangega — Allow kar dena.)
4. Form mein ye values check karo (Node detect hone par zyadatar auto-bhar jati hain):
   - **Name:** `my-smart-study-planner` → URL banega `https://my-smart-study-planner.onrender.com` (naam pehle se liya hua ho to Render peeche number laga dega — wohi URL tumhara hai)
   - **Region:** Singapore (India se sabse paas, tez chalega)
   - **Branch:** `main` · **Root Directory:** khaali · **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type / Plan:** **Free**
5. **Create Web Service** dabao. 2–4 minute logs chalenge, phir status **Live** ho jayega.
6. Upar diya URL kholo aur test karo: wake-up/bedtime setup → demo sign-in → dashboard par 🔴 LIVE hero dikhe to **success!** 🎉
   (`PORT` tum bilkul set mat karna — Render khud sahi port deta hai aur hamara server usi par chal padta hai.)

> Shortcut tareeka: repo mein `render.yaml` pehle se hai — Render dashboard mein **+ New → Blueprint** karke wahi repo connect karne se saari settings auto-set ho jati hain. Upar wala manual tareeka zyada samajhne layak hai, jo chaaho use karo.

### Part 3: Student ko bhejo
Upar mila URL WhatsApp par bhej do — bas. Pehli baar kholne par free tier par ~1 minute jagane wala page aayega, ye normal hai.

### Free tier ki 3 zaroori baatein (dhyan se padho)
1. **Neend (spin-down):** 15 minute istemal na ho to site so jati hai; agli visit par ~1 minute me jagti hai aur beech me loading page dikhta hai. Mahine ke 750 free hours milte hain — ek student ke liye kaafi hain (soyi hui site hours nahi gin-ti).
2. **Data ki kamzori:** free par disk temporary hota hai — redeploy/restart/spin-down par `data/store.json` reset ho sakta hai, matlab accounts aur progress ud sakta hai. Isliye: student se kabhi-kabhi Settings → **Export backup (.json)** lekar rakhte raho. Free trial/demo ke liye perfect hai; jab permanent use ho, paid plan par **Persistent Disk** laga kar Environment mein `DATA_DIR=/var/data` set kar dena (server me support add kar diya hai) — data phir kabhi nahi udega.
3. **Google sign-in:** Free par bhi chalega — bas baad me Environment tab mein `GOOGLE_CLIENT_ID` daalna hoga (neeche steps). Tab tak demo sign-in (naam+email) bilkul waise hi kaam karega.

---

## Option B — VPS par permanent (best, ~₹300–500/month)

Hostinger / DigitalOcean / Hetzner se ek chhota Linux VPS lo (1 GB RAM kaafi hai), phir:

```bash
# 1) Node.js 20 install karo
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs

# 2) PM2 (server ko 24x7 chalane ke liye)
sudo npm install -g pm2 caddy

# 3) Project files /opt/planner mein daalo (zip extract karke), phir:
cd /opt/planner
echo "GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com" > .env
pm2 start server.mjs --name planner
pm2 save && pm2 startup
```

4) Domain hai to DNS mein ek **A record** bana kar VPS ka IP daal do.
5) HTTPS ke liye Caddy (automatic free SSL):
   ```bash
   echo "yourdomain.com {
     reverse_proxy 127.0.0.1:8003
   }" | sudo tee /etc/caddy/Caddyfile
   sudo systemctl restart caddy
   ```
   Domain nahi hai to bina domain ke sirf `http://your-server-ip:8003` par bhi chalega
   (lekin Google sign-in ke liye proper domain/HTTPS behtar rehta hai).

Ye wala sabse reliable hai: server hamesha on, data `data/store.json` mein safe (backup lete raho),
apna domain laga sakte ho.

## Option C — Apne computer par chalakar share karo (sirf same Wi-Fi ke liye)

```bash
node server.mjs
```
Phir same Wi-Fi par dusre device se `http://<tumhara-computer-IP>:8003` kholo.
Ye sirf ghar/classroom demo ke liye hai — internet par sabko nahi milega.

---

## Student (user) ko website kaise dein

1. Deploy ke baad mila URL (jaise `https://my-smart-study-planner.onrender.com` ya apna domain)
   WhatsApp par bhej do — bas yehi website hai.
2. Student us link ko kisi bhi browser (phone/laptop) mein kholta hai:
   - Pehle setup mein sirf **wake-up time** aur **bedtime** mangega.
   - Phir **Sign in** karega — Google Client ID lagaya hai to "Sign in with Google",
     warna demo sign-in (naam + email).
3. Uuska saara progress (chapters, ticks, revisions) uske account mein cloud par save hota hai —
   phone par jo kiya, laptop par wahi dikhega. Har student ka data alag-alag account mein safe hai.
4. **Dhyan do:** server hamesha on rehna chahiye (VPS/Render). Server band = website nahi khulegi.
   Aur kabhi-kabhi `data/store.json` ka backup download karke rakh lena.

## Google sign-in enable karna (optional, free, 3 minute)

Bina iske demo sign-in (naam+email) bilkul waise hi chalta hai, per-account data bhi save hota hai.
Real "Sign in with Google" chahiye to:

1. [console.cloud.google.com](https://console.cloud.google.com) → naya project banao
   (ya existing) → **APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application**
2. **Authorized JavaScript origins** mein apni deployed website ka URL daal do
   (jaise `https://my-smart-study-planner.onrender.com` — bilkul wahi URL)
3. Client ID copy karke hosting ke Environment settings mein `GOOGLE_CLIENT_ID` naam se paste karo
   (Render: Environment tab · VPS: `.env` file mein, phir server restart)
4. Done — site par real Google button aa jayega, demo sign-in band ho jayega.

## Quick checklist

- [ ] Zip ki files GitHub repo mein upload ki (Option A) **ya** VPS mein daali (Option B)
- [ ] Start command `node server.mjs` set kiya
- [ ] `PORT` hosting ko set karne diya (khud 8003 mat likho — hosting apna port deta hai)
- [ ] Live URL mil gaya → browser mein khol kar test kiya
- [ ] (Optional) `GOOGLE_CLIENT_ID` lagaya
- [ ] URL student ko WhatsApp par bheja
- [ ] `data/store.json` ka backup lene ki aadat rakhi
