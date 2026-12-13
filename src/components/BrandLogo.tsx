import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'h-9 w-9' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 512 512"
    className={className}
    aria-hidden="true"
  >
    <rect width="512" height="512" rx="112" fill="#0F172A" />
    <path
      d="M96 242L256 108L416 242"
      fill="none"
      stroke="#F8FAFC"
      strokeWidth="28"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M144 236V384C144 395.046 152.954 404 164 404H348C359.046 404 368 395.046 368 384V236L256 142L144 236Z"
      fill="#1E3A8A"
      stroke="#F8FAFC"
      strokeWidth="22"
      strokeLinejoin="round"
    />
    <path
      d="M214 404V298C214 274.804 232.804 256 256 256C279.196 256 298 274.804 298 298V404"
      fill="#0F172A"
      stroke="#F8FAFC"
      strokeWidth="20"
      strokeLinejoin="round"
    />
    <circle cx="256" cy="202" r="18" fill="#38BDF8" />
  </svg>
);
