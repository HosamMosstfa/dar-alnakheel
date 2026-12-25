import { BRAND_CONFIG } from "../config/brand.mjs";

// EmailJS settings come from the environment only. They are never read from
// localStorage, so a tampered browser cannot redirect customer details to
// someone else's mailbox.
export function getInitialEmailConfig() {
  return {
    serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || "",
    templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "",
    publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "",
  };
}

export function buildMailtoLink(formData = {}) {
  const subject = encodeURIComponent(
    `طلب تكليف جديد - ${formData.projectType || "دار النخيل"}`,
  );
  const body = encodeURIComponent(
    [
      `الاسم: ${formData.name || "—"}`,
      `البريد: ${formData.email || "—"}`,
      `الجوال: ${formData.phone || "—"}`,
      `نوع الطلب: ${formData.projectType || "—"}`,
      `الخط: ${formData.font || "—"}`,
      `الورق: ${formData.paper || "—"}`,
      "",
      `النص المطلوب:`,
      formData.customText || "—",
      "",
      `ملاحظات:`,
      formData.notes || "—",
    ].join("\n"),
  );
  return `mailto:${BRAND_CONFIG.email}?subject=${subject}&body=${body}`;
}

export async function sendCommissionEmail({ config, formData }) {
  if (!config?.serviceId || !config?.templateId || !config?.publicKey) {
    return { skipped: true };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        service_id: config.serviceId,
        template_id: config.templateId,
        user_id: config.publicKey,
        template_params: {
          name: formData.name || "",
          email: formData.email || "",
          phone: formData.phone || "",
          projectType: formData.projectType || "",
          font: formData.font || "",
          paper: formData.paper || "",
          customText: formData.customText || "",
          notes: formData.notes || "",
        },
      }),
    });
    if (!res.ok) {
      throw new Error("تعذر إرسال البريد الآن. يمكنك استخدام زر البريد الافتراضي.");
    }
    return { ok: true };
  } finally {
    clearTimeout(timeout);
  }
}
