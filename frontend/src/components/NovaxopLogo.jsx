import React from 'react';

export default function NovaxopLogo({ showTagline = false, size = 'md' }) {
  const iconSize = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 p-0.5 shadow-glow ${iconSize}`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#060B1E]">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 23V9L16 19L26 9V23"
              stroke="url(#novaxop_grad)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="8.5" r="2.2" fill="#38BDF8" />
            <circle cx="6" cy="23.5" r="1.8" fill="#8B5CF6" />
            <circle cx="26" cy="23.5" r="1.8" fill="#3B82F6" />
            <defs>
              <linearGradient
                id="novaxop_grad"
                x1="6"
                y1="9"
                x2="26"
                y2="23"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#38BDF8" />
                <stop offset="0.5" stopColor="#3B82F6" />
                <stop offset="1" stopColor="#A78BFA" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      <div className="leading-none">
        <div className={`font-display font-extrabold tracking-[0.14em] ${textSize}`}>
          <span className="text-white">NOVA</span>
          <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
            XOP
          </span>
        </div>
        {showTagline && (
          <p className="mt-1 text-[10px] font-medium tracking-[0.2em] text-slate-400 uppercase">
            People. Performance. Progress.
          </p>
        )}
      </div>
    </div>
  );
}
