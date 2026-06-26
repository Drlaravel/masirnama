/**
 * Ready-made examples. Each is pure DSL text — the parser does the rest.
 * Persian examples are fully Persian; English examples fully English (no mixing).
 */
export interface Example {
  id: string;
  title: string;
  lang: "fa" | "en";
  dsl: string;
}

export const DEFAULT_EXAMPLE_DSL = `# ورود با کد تایید

شروع: شروع
صفحه: ورود شماره موبایل
کار: ارسال کد تایید
صفحه: وارد کردن کد تایید
سوال: کد درست است؟
موفق: ورود موفق
خطا: کد اشتباه

شروع -> ورود شماره موبایل -> ارسال کد تایید -> وارد کردن کد تایید -> کد درست است؟
کد درست است؟ -- بله --> ورود موفق
کد درست است؟ -- نه --> کد اشتباه
کد اشتباه -- تلاش دوباره --> وارد کردن کد تایید
`;

export const EXAMPLES: Example[] = [
  {
    id: "signup",
    title: "ثبت‌نام کاربر",
    lang: "fa",
    dsl: `# ثبت‌نام کاربر

تنظیمات:
زبان: فارسی
جهت: راست به چپ
وضعیت: آماده
مالک: تیم محصول

شروع: شروع مسیر

صفحه: ورود شماره موبایل
توضیح: کاربر شماره موبایل خود را وارد می‌کند
اکشن: وارد کردن شماره و زدن دکمه ادامه
مالک: محصول
وضعیت: آماده
اولویت: بالا
معیار پذیرش: شماره معتبر باشد و دکمه ادامه فعال شود

کار: ارسال کد تایید
توضیح: سیستم کد تایید را ارسال می‌کند
API: POST /auth/send-otp
رویداد: otp_requested
وضعیت: در حال انجام

صفحه: وارد کردن کد تایید
توضیح: کاربر کد پیامک‌شده را وارد می‌کند
اکشن: وارد کردن کد ۵ رقمی
محدودیت: حداکثر ۳ تلاش

سوال: کد درست است؟
شرط: کد واردشده با کد ارسال‌شده برابر باشد

موفق: ورود موفق
نتیجه: کاربر وارد داشبورد می‌شود

خطا: کد اشتباه
توضیح: پیام خطا نمایش داده می‌شود
راهکار: امکان تلاش دوباره وجود دارد

شروع مسیر -> ورود شماره موبایل -> ارسال کد تایید -> وارد کردن کد تایید -> کد درست است؟
کد درست است؟ -- بله --> ورود موفق
کد درست است؟ -- نه --> کد اشتباه
کد اشتباه -- تلاش دوباره --> وارد کردن کد تایید
`,
  },
  { id: "otp", title: "ورود با OTP", lang: "fa", dsl: DEFAULT_EXAMPLE_DSL },
  {
    id: "subscription",
    title: "خرید اشتراک",
    lang: "fa",
    dsl: `# خرید اشتراک

شروع: شروع
صفحه: انتخاب پلن
پرداخت: پرداخت
سوال: پرداخت موفق بود؟
موفق: فعال‌سازی اشتراک
خطا: خطای پرداخت

شروع -> انتخاب پلن -> پرداخت -> پرداخت موفق بود؟
پرداخت موفق بود؟ -- بله --> فعال‌سازی اشتراک
پرداخت موفق بود؟ -- نه --> خطای پرداخت
خطای پرداخت -- تلاش دوباره --> پرداخت
`,
  },
  {
    id: "payment-fail",
    title: "پرداخت ناموفق",
    lang: "fa",
    dsl: `# پرداخت ناموفق

شروع: شروع
صفحه: صفحه پرداخت
پرداخت: پرداخت آنلاین
سوال: تراکنش موفق بود؟
خطا: تراکنش ناموفق
صفحه: انتخاب روش دیگر
موفق: پرداخت کامل شد

شروع -> صفحه پرداخت -> پرداخت آنلاین -> تراکنش موفق بود؟
تراکنش موفق بود؟ -- بله --> پرداخت کامل شد
تراکنش موفق بود؟ -- نه --> تراکنش ناموفق
تراکنش ناموفق -- روش دیگر --> انتخاب روش دیگر
انتخاب روش دیگر -> پرداخت آنلاین
`,
  },
  {
    id: "onboarding",
    title: "آنبوردینگ کاربر",
    lang: "fa",
    dsl: `# آنبوردینگ کاربر

شروع: نصب اپلیکیشن
صفحه: خوش‌آمدگویی
صفحه: معرفی امکانات
صفحه: دسترسی‌ها
کار: ساخت پروفایل
موفق: ورود به داشبورد

نصب اپلیکیشن -> خوش‌آمدگویی -> معرفی امکانات -> دسترسی‌ها -> ساخت پروفایل -> ورود به داشبورد
`,
  },
  {
    id: "admin-approve",
    title: "تایید ادمین",
    lang: "fa",
    dsl: `# تایید ادمین

شروع: ارسال درخواست
صفحه: صف بررسی
سوال: درخواست تایید شد؟
موفق: انتشار
خطا: رد درخواست

ارسال درخواست -> صف بررسی -> درخواست تایید شد؟
درخواست تایید شد؟ -- بله --> انتشار
درخواست تایید شد؟ -- نه --> رد درخواست
رد درخواست -- ویرایش --> صف بررسی
`,
  },
  {
    id: "multi-role",
    title: "فلو چندنقشی",
    lang: "fa",
    dsl: `# فلو چندنقشی سفارش

نقش: کاربر
صفحه: ثبت سفارش
صفحه: پیگیری سفارش

نقش: سیستم
کار: بررسی موجودی
API: ثبت سفارش در انبار

نقش: پشتیبانی
یادداشت: در صورت مشکل، پشتیبانی سفارش را بررسی می‌کند

ثبت سفارش -> بررسی موجودی -> ثبت سفارش در انبار -> پیگیری سفارش
`,
  },
  {
    id: "api-heavy",
    title: "فلو API محور",
    lang: "fa",
    dsl: `# جریان احراز هویت API

شروع: شروع
کار: درخواست توکن
API: دریافت توکن
API: POST /auth/token
دیتابیس: ذخیره نشست
سوال: توکن معتبر است؟
موفق: دسترسی مجاز
خطا: دسترسی رد شد

شروع -> درخواست توکن -> دریافت توکن -> ذخیره نشست -> توکن معتبر است؟
توکن معتبر است؟ -- بله --> دسترسی مجاز
توکن معتبر است؟ -- نه --> دسترسی رد شد
`,
  },
  {
    id: "error-retry",
    title: "سناریوی خطا و retry",
    lang: "fa",
    dsl: `# آپلود فایل با تلاش مجدد

شروع: شروع
صفحه: انتخاب فایل
کار: آپلود فایل
سوال: آپلود موفق بود؟
موفق: نمایش فایل
خطا: خطای آپلود

شروع -> انتخاب فایل -> آپلود فایل -> آپلود موفق بود؟
آپلود موفق بود؟ -- بله --> نمایش فایل
آپلود موفق بود؟ -- نه --> خطای آپلود
خطای آپلود -- تلاش دوباره --> آپلود فایل
`,
  },
  {
    id: "quick",
    title: "فلو ساده ۳۰ ثانیه‌ای",
    lang: "fa",
    dsl: `# خرید سریع

شروع: شروع
صفحه: انتخاب محصول
پرداخت: پرداخت
موفق: ثبت سفارش

شروع -> انتخاب محصول -> پرداخت -> ثبت سفارش
`,
  },
  // --- English examples (kept fully English) ---
  {
    id: "en-signup",
    title: "User Signup (EN)",
    lang: "en",
    dsl: `# User Signup

settings:
language: english
direction: left-to-right
status: ready
owner: product team

start: Start

screen: Enter Phone Number
description: User enters their mobile number
action: Type phone number and continue
owner: Product
status: Ready
priority: High

action: Send Verification Code
description: System sends an OTP code
api: POST /auth/send-otp
event: otp_requested

screen: Enter Verification Code
description: User enters the received code

question: Is the code correct?

success: Login Successful
error: Invalid Code

Start -> Enter Phone Number -> Send Verification Code -> Enter Verification Code -> Is the code correct?
Is the code correct? -- Yes --> Login Successful
Is the code correct? -- No --> Invalid Code
Invalid Code -- Retry --> Enter Verification Code
`,
  },
  {
    id: "en-checkout",
    title: "Checkout (EN)",
    lang: "en",
    dsl: `# Checkout

start: Start
screen: Choose Plan
payment: Pay
question: Payment successful?
success: Activate Subscription
error: Payment Failed

Start -> Choose Plan -> Pay -> Payment successful?
Payment successful? -- Yes --> Activate Subscription
Payment successful? -- No --> Payment Failed
Payment Failed -- Retry --> Pay
`,
  },
];
