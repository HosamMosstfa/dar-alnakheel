export default function BrandLogo({ size = "md", className = "" }) {
  const dimensions =
    {
      sm: "h-8 w-8",
      md: "h-10 w-10",
      lg: "h-12 w-12",
    }[size] || "h-10 w-10";

  const iconSizes =
    {
      sm: "h-4 w-4",
      md: "h-5 w-5",
      lg: "h-6 w-6",
    }[size] || "h-5 w-5";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center border border-[#14261E] bg-[#14261E] text-[#FBF9F5] transition-all duration-200 group-hover:scale-105 group-hover:border-[#9E2A2B] group-hover:bg-[#9E2A2B] ${dimensions} ${className}`}
    >
      {/* إطار ذهبي داخلي رفيع يعزز الطابع التراثي */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] border border-[#D4AF37]/45"
      />

      {/* رمز سن قلم الخط العربي + نقطة تحمير */}
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`relative z-10 ${iconSizes}`}
        aria-hidden="true"
      >
        {/* جسم سن القلم المائل */}
        <path
          d="M21.5 6.5L11.5 16.5L15.5 20.5L25.5 10.5L21.5 6.5Z"
          fill="currentColor"
        />
        {/* طرف القلم المدبب */}
        <path
          d="M10.5 17.5L7.5 24.5L14.5 21.5L10.5 17.5Z"
          fill="currentColor"
        />
        {/* شق السن الدقيق */}
        <line
          x1="18.5"
          y1="11.5"
          x2="13.2"
          y2="16.8"
          stroke="#14261E"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* نقطة التحمير الحمراء */}
        <circle cx="22.5" cy="22.5" r="3.2" fill="#E05A5B" />
      </svg>
    </span>
  );
}
