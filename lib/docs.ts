/** In-app guide content. Kept as data so the UI stays declarative. */
export interface DocSection {
  q: { fa: string; en: string };
  a: { fa: string; en: string };
}

export const DOCS: DocSection[] = [
  {
    q: { fa: "مسیرنما چیست؟", en: "What is MasirNama?" },
    a: {
      fa: "ابزاری برای تبدیل متن ساده و ساختاریافته به فلوی تصویری، مستند، سناریوی تست و خروجی قابل ارائه. به‌جای ابزار پیچیده، فقط می‌نویسید و مسیر را می‌بینید.",
      en: "A tool that turns simple structured text into a visual flow, docs, test cases, and shareable output. Instead of complex tools, you just write and see the path.",
    },
  },
  {
    q: { fa: "چطور در ۳۰ ثانیه فلو بسازم؟", en: "How do I build a flow in 30 seconds?" },
    a: {
      fa: "هر مرحله را با الگوی «نوع: عنوان» بنویسید (مثل «صفحه: ورود»)، بعد با «->» مراحل را به هم وصل کنید. همین کافی است؛ نیازی به id یا کروشه نیست.",
      en: 'Write each step as "type: Title" (e.g. "screen: Login"), then connect steps with "->". That is enough — no ids or brackets needed.',
    },
  },
  {
    q: { fa: "مرحله چیست؟", en: "What is a step?" },
    a: {
      fa: "هر node یک مرحله از مسیر کاربر است: شروع، صفحه، کار، سوال، موفق، خطا، API، پرداخت و… عنوان هر مرحله شناسهٔ آن است.",
      en: "Each node is a step in the user journey: start, screen, action, question, success, error, api, payment, etc. The title is its identity.",
    },
  },
  {
    q: { fa: "اتصال چیست؟", en: "What is a connection?" },
    a: {
      fa: "با «الف -> ب» دو مرحله را وصل می‌کنید. زنجیره هم مجاز است: «الف -> ب -> ج». برای برچسب: «الف -- بله --> ب».",
      en: 'Use "A -> B" to connect two steps. Chains work too: "A -> B -> C". For a label: "A -- Yes --> B".',
    },
  },
  {
    q: { fa: "سوال چیست؟", en: "What is a question?" },
    a: {
      fa: "به‌جای «تصمیم»، از «سوال» استفاده می‌کنیم چون برای مدیر محصول طبیعی‌تر است. هر سوال بهتر است حداقل دو خروجی با برچسب بله/نه داشته باشد.",
      en: 'Instead of "decision" we use "question" because it is more natural for product folks. A question should have at least two labeled (Yes/No) outputs.',
    },
  },
  {
    q: { fa: "چطور مسیر موفقیت و خطا بسازم؟", en: "How do I build success and error paths?" },
    a: {
      fa: "یک مرحله «موفق: ...» و یک «خطا: ...» تعریف کنید و خروجی‌های سوال را به آن‌ها وصل کنید. برای retry، از مرحله خطا یک اتصال بازگشت بزنید.",
      en: 'Define a "success: ..." and an "error: ..." step and connect question branches to them. For retry, draw a back-edge from the error step.',
    },
  },
  {
    q: { fa: "چطور API و پرداخت تعریف کنم؟", en: "How do I define API and payment?" },
    a: {
      fa: "«API: POST /auth/send-otp» یک endpoint روی مرحله ثبت می‌کند. «پرداخت: ...» یک مرحله پرداخت می‌سازد که باید هم مسیر موفق و هم ناموفق داشته باشد.",
      en: '"api: POST /auth/send-otp" attaches an endpoint. "payment: ..." creates a payment step that should have both success and failure paths.',
    },
  },
  {
    q: { fa: "چطور نقش/گروه بسازم؟", en: "How do I use roles/groups?" },
    a: {
      fa: "«گروه: احراز هویت» مراحل بعدی را در یک گروه قرار می‌دهد. «نقش: کاربر» مراحل را به یک swimlane نسبت می‌دهد.",
      en: '"group: Authentication" puts following steps in a group. "role: User" assigns steps to a swimlane.',
    },
  },
  {
    q: { fa: "چطور خروجی بگیرم؟", en: "How do I export?" },
    a: {
      fa: "از نوار ابزار می‌توانید JSON، Markdown، Mermaid، متن اشتراکی و تصویر PNG/SVG بگیرید. برای QA و توسعه، JSON و Markdown کاربردی‌ترند.",
      en: "From the toolbar you can export JSON, Markdown, Mermaid, share text, and PNG/SVG images. JSON and Markdown are most useful for QA and dev.",
    },
  },
  {
    q: { fa: "بهترین روش نوشتن فلو برای تیم چیست؟", en: "Best practice for team flows?" },
    a: {
      fa: "یک فلو را با یک زبان بنویسید، عنوان‌ها را یکتا نگه دارید، برای هر سوال دو شاخه بگذارید، و مسیر خطا را فراموش نکنید. از پنل اعتبارسنجی برای پیدا کردن نقص‌ها کمک بگیرید.",
      en: "Keep one flow in one language, keep titles unique, give each question two branches, and never forget the error path. Use the validation panel to find gaps.",
    },
  },
];
