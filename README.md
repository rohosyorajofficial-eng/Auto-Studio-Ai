# AutoStudio AI

বাংলা ও ইংরেজি শর্ট ভিডিও বানানোর স্টুডিও (React + Express + Gemini)।

## চালানো
Node.js 22.12 বা নতুন লাগবে।

```bash
npm install
cp .env.example .env    # ঐচ্ছিক: শুরুতেই GEMINI_API_KEY সেট করুন
npm run dev             # http://localhost:3000
```

লোকাল অ্যাপে **Studio Settings → Gemini API Key** থেকে key পেস্ট করে Save করা যায়। এটি server-side `.env`-এ সংরক্ষিত হয়, browser storage-এ নয়; key পরিবর্তন/মোছার UI কেবল একই মেশিনের localhost থেকে কাজ করে। Render-এর মতো hosted deployment-এ key Render-এর environment settings-এ দিন।

## অনলাইনে চালু করা (Render)
1. render.com-এ GitHub দিয়ে লগইন করুন।
2. New → Blueprint → এই রিপো বেছে নিন।
3. GEMINI_API_KEY দিন (Pexels/Pixabay ঐচ্ছিক)।

GitHub Pages-এ চলবে না, কারণ অ্যাপটির সার্ভার (server.ts) দরকার।

## জানা সীমাবদ্ধতা
- Gemini API key না থাকলে বা free quota/service unavailable হলে script, SEO ও scene তৈরিতে local offline fallback চলে; সেগুলো AI-generated content-এর সমমানের নয়।
- ব্রাউজারের নিজস্ব ভয়েস preview-তে শোনা যেতে পারে, কিন্তু exported video-তে রেকর্ড হয় না। Voice track পেতে Gemini neural TTS বা নিজের recorded audio ব্যবহার করুন।
- ফ্রি বাংলা নিউরাল ভয়েসের দৈনিক সীমা আছে।
- Hugging Face MCP config কেবল editor-agent tools-এর জন্য; app-এর runtime inference fallback হিসেবে এটি যুক্ত নয়। Hugging Face Inference Providers-এ usage/credits লাগতে পারে, তাই free-only mode সেগুলো স্বয়ংক্রিয়ভাবে কল করে না।
- কখনো আসল API কী GitHub-এ কমিট করবেন না।
