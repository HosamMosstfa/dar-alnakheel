const EMAIL_CONFIG_KEY = "dar_alnakheel_email_config_v1";

export function getInitialEmailConfig() {
  let saved;
  try {
    const parsed = JSON.parse(localStorage.getItem(EMAIL_CONFIG_KEY) || "{}");
    saved = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    saved = {};
  }
  return {
    serviceId: saved.serviceId || import.meta.env.VITE_EMAILJS_SERVICE_ID || "",
    templateId: saved.templateId || import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "",
    publicKey: saved.publicKey || import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "",
  };
}

export function saveEmailConfig(config) {
  try {
    localStorage.setItem(EMAIL_CONFIG_KEY, JSON.stringify(config || {}));
  } catch {
    // Ignore unavailable browser storage.
  }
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
  return `mailto:orders@daralnakheel.sa?subject=${subject}&body=${body}`;
}

export async function sendCommissionEmail({ config, formData }) {
  if (!config?.serviceId || !config?.templateId || !config?.publicKey) {
    return { skipped: true };
  }
  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: config.serviceId,
      template_id: config.templateId,
      user_id: config.publicKey,
      template_params: formData,
    }),
  });
  if (!res.ok) {
    throw new Error("تعذر إرسال البريد الآن. يمكنك استخدام زر البريد الافتراضي.");
  }
  return { ok: true };
}
