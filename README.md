<div align="center">

# دار النخيل للطباعة والخط العربي
### Dar Al-Nakheel Fine Press & Arabic Calligraphy

**منصة رقمية ومطبعة فنية تفاعلية تجمع بين أصالة المخطوطات العربية وتقنيات الطباعة المتحفية المعاصرة.**  
*An interactive artisanal printshop & Arabic calligraphy studio bridging classical manuscript heritage with contemporary fine printing.*

[![React](https://img.shields.io/badge/React-19-14261E?style=flat-square&logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-9E2A2B?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-14261E?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-C59B27?style=flat-square&logo=supabase)](https://supabase.com/)

</div>

---

## نظرة عامة | Overview

**دار النخيل للطباعة والخط العربي** هو تطبيق ويب متكامل للتجارة الإلكترونية والتصميم التفاعلي، يتيح للمقتنين والمهتمين بالفن الإسلامي والخط العربي معاينة النصوص العربية المشكولة حياً، تلوين علامات التشكيل بالزنجفر الأحمر (*التحمير*) على طريقة مطابع بولاق التاريخية، تخصيص المقاسات والأوراق القطنية والإطارات المتحفية، أو طلب تكليفات خطية حصرية.

**Dar Al-Nakheel Fine Press** is a full-featured interactive e-commerce and calligraphy studio web application. It empowers collectors and cultural institutions to compose vocalized Arabic typography live, toggle traditional vermilion rubrication (*Tahmir*), customize museum-grade cotton papers and frames, acquire numbered editions, or commission bespoke hand-lettered works.

---

## المميزات الرئيسية | Key Features

| الميزة (العربية) | Feature (English) | الوصف التقني والوظيفي |
| :--- | :--- | :--- |
| **مختبر الخط وتحمير التشكيل** | **Interactive Specimen & Rubrication Lab** | كتابة نصوص عربية مشكولة مع تلوين الحركات تلقائياً بالأحمر القاني (`#9E2A2B`)، والتبديل بين خطوط النسخ الأميري، الكوفي الهندسي، والرقعة الديوانية مع معاينة الإضاءة المتحفية على الجدار. |
| **أرشيف المقتنيات والإصدارات** | **Curated Archive & Limited Editions** | استعراض وتصفية المعلقات الشعرية، الهويات البصرية، والإصدارات المحدودة مع نافذة تخصيص فورية للمقاس والإطار ونوع الورق وحساب السعر ديناميكياً. |
| **خدمة التكليف الخاص** | **Bespoke Calligraphy Commissions** | نموذج طلب أعمال خطية مخصصة (لوحات جدارية، شعارات تجارية، وثائق إهداء) مع تسعير تقديري فوري وإمكانية نقل النص مباشرة من مختبر الخط. |
| **سلة المقتنيات والفوترة الضريبية** | **Collector Cart & Tax Invoicing** | دعم أكواد الخصم (`NAKHEEL10`, `VIP20`, `DAMMAM50`)، حساب الشحن المجاني تلقائياً، حساب ضريبة القيمة المضافة (15%)، وإصدار فاتورة ضريبية مبسطة قابلة للطباعة. |
| **لوحة تحكم المقتني والإدارة** | **Collector & Admin Studios** | تتبع مراحل تنفيذ الطلب (مراجعة ← تخطيط وطباعة ← شحن ← تسليم)، حفظ المسودات الخطية، وإدارة كتالوج المنتجات وحالات الطلبات ورقم التتبع. |
| **ثنائي اللغة والوضع الليلي** | **Bilingual (AR/EN) & Dark Mode** | دعم كامل لاتجاهي `RTL` و`LTR` مع تبديل فوري بين العربية والإنجليزية، ووضع ليلي فاخر (*Emerald Obsidian & Gold*). |

---

## التقنيات المستخدمة | Tech Stack

- **Frontend:** React, Vite, Tailwind CSS v4, Lucide Icons
- **Typography:** Google Fonts (`Amiri`, `Reem Kufi`, `Aref Ruqaa`, `IBM Plex Sans Arabic`)
- **Backend & Auth:** Supabase (PostgreSQL, Row Level Security, Auth) مع وضع تشغيل محلي تلقائي (`Demo Fallback Mode`) عبر `localStorage` في حال عدم ربط المفاتيح.
- **Notifications:** EmailJS (اختياري لإشعارات التكليف الخاص).

---

## هيكلة المشروع | Project Structure

```text
dar-alnakheel/
├── index.html                  # إعداد خطوط الخط العربي والاتجاه الافتراضي RTL
├── src/
│   ├── components/             # مكونات الواجهة (Navbar, HeroSection, SpecimenLab, ArchiveSection, ...)
│   ├── context/                # إدارة الحالة (AuthContext, CartContext, LanguageContext, ThemeContext, ToastContext)
│   ├── data/                   # كتالوج الخطوط والمنتجات وحالات الطلبات (catalog.js)
│   ├── lib/                    # تهيئة عميل Supabase (supabase.js)
│   ├── utils/                  # منطق التسعير، تحمير التشكيل، المولدات، وخدمات المنتجات والبريد
│   ├── App.jsx                 # الهيكل الرئيسي وتوجيه العروض (Store / Dashboard / Admin)
│   ├── index.css               # أنماط Tailwind والوضع الليلي والأنيميشن وتنسيق الطباعة
│   └── main.jsx                # نقطة دخول التطبيق
└── package.json
