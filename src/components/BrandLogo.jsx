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
      className={`brand-mark relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-[#C59B27]/55 bg-[#14261E] text-[#FBF9F5] shadow-[inset_0_0_0_2px_rgba(251,249,245,.08)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[#C59B27] ${dimensions} ${className}`}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`relative z-10 ${iconSizes} drop-shadow-sm`}
        aria-hidden="true"
      >
        <path d="M5 24.5C10.4 23.1 16.2 18.5 20.7 12.2C23 9 24.7 6.4 25.9 4.2C26.5 5.8 26.7 7.7 26.2 9.7C24.9 14.6 20.7 20.3 15.1 23.7C11.7 25.8 8.2 26.8 5 27.1V24.5Z" fill="#FBF9F5"/>
        <path d="M8.2 24.1C12.4 21.9 17.1 18 20.7 13.1" stroke="#C59B27" strokeWidth="1.1" strokeLinecap="round"/>
        <path d="M5 27.1L2.8 29.3L7.4 27.7L5 27.1Z" fill="#9E2A2B"/>
        <circle cx="23.8" cy="24.2" r="2.8" fill="#9E2A2B"/>
        <circle cx="23.8" cy="24.2" r="1.15" fill="#E8C86A"/>
      </svg>
      <span aria-hidden="true" className="absolute inset-[3px] border border-[#C59B27]/25" />
    </span>
  );
}
