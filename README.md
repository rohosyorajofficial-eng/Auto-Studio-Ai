# AutoStudio AI

বাংলা ও ইংরেজি শর্ট ভিডিও বানানোর স্টুডিও (React + Express + Gemini)।

## চালানো
Node.js 22.12 বা নতুন লাগবে।

```bash
npm install
cp .env.example .env    # .env ফাইলে GEMINI_API_KEY বসান
npm run dev             # http://localhost:3000
```

## অনলাইনে চালু করা (Render)
1. render.com-এ GitHub দিয়ে লগইন করুন।
2. New → Blueprint → এই রিপো বেছে নিন।
3. GEMINI_API_KEY দিন (Pexels/Pixabay ঐচ্ছিক)।

GitHub Pages-এ চলবে না, কারণ অ্যাপটির সার্ভার (server.ts) দরকার।

## জানা সীমাবদ্ধতা
- ব্রাউজারের নিজস্ব ভয়েস এক্সপোর্ট করা ভিডিওতে রেকর্ড হয় না। Gemini বাংলা ভয়েস বা নিজের অডিও ব্যবহার করুন।
- ফ্রি বাংলা নিউরাল ভয়েসের দৈনিক সীমা আছে।
- কখনো আসল API কী GitHub-এ কমিট করবেন না।
