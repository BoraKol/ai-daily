# 🤖 AI Daily - Yapay Zeka Haber Blogu

> Gemini AI ve Google Search Grounding ile güçlendirilmiş, gerçek zamanlı yapay zeka haber platformu.

![React](https://img.shields.io/badge/React-19.x-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase)

---

## ✨ Özellikler

- 🔍 **Güncel AI Haberleri** - Gemini AI + Google Search ile gerçek zamanlı haber toplama
- 📊 **Görüntülenme İstatistikleri** - Firebase Firestore ile gerçek istatistik takibi
- 🌙 **Karanlık/Aydınlık Mod** - Göz dostu tema desteği
- 📁 **Haber Kaydetme** - Klasörlerle organize edin
- 📱 **Responsive Tasarım** - Mobil uyumlu arayüz
- 🏷️ **Kategori Filtreleme** - LLM, Robotik, Araçlar ve daha fazlası
- ♾️ **Sonsuz Kaydırma** - Daha fazla haber yükleyin

---

## 🚀 Kurulum

### 1. Projeyi Klonlayın
```bash
git clone https://github.com/BoraKol/ai-daily.git
cd ai-daily
npm install
```

### 2. Environment Variables
`.env.example` dosyasını `.env.local` olarak kopyalayın ve değerleri doldurun:

```env
# Gemini API - https://aistudio.google.com/apikey
GEMINI_API_KEY=your_gemini_api_key

# Firebase - https://console.firebase.google.com
VITE_FIREBASE_API_KEY=your_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:xxx:web:xxx
```

### 3. Firebase Firestore Kurulumu
1. [Firebase Console](https://console.firebase.google.com)'da yeni proje oluşturun
2. Firestore Database → Create Database → Test Mode
3. Web App ekleyin ve config bilgilerini `.env.local`'a kopyalayın

### 4. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```

---

## 📦 Deployment

### Vercel
1. [Vercel](https://vercel.com)'e GitHub repo'nuzu bağlayın
2. Environment Variables ekleyin (yukarıdaki tüm değişkenler)
3. Deploy!

### Environment Variables (Vercel)
```
GEMINI_API_KEY
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

---
## 🛠️ Teknolojiler

| Teknoloji | Kullanım |
|-----------|----------|
| React 19 | UI Framework |
| TypeScript | Type Safety |
| Vite | Build Tool |
| Gemini AI | Haber Üretimi |
| Firebase Firestore | İstatistik Veritabanı |
| Recharts | Trend Grafikleri |
| TailwindCSS-style | Styling |

---
## 📁 Proje Yapısı

``` markdown 

ai-daily/
├── components/
│   ├── NewsCard.tsx      # Haber kartı bileşeni
│   ├── LoadingScreen.tsx # Yükleniyor ekranı
│   └── SettingsModal.tsx # Ayarlar modal
├── services/
│   ├── geminiService.ts  # Gemini AI entegrasyonu
│   ├── firebase.ts       # Firebase config
│   └── viewStatsService.ts # Görüntülenme istatistikleri
├── App.tsx               # Ana uygulama
├── types.ts              # TypeScript tipleri
└── vite.config.ts        # Vite konfigürasyonu
```
---

## 📄 Lisans

MIT License - Özgürce kullanın! 🎉

---

<p align="center">
  Made with ❤️ using Gemini AI
</p>
