import React from 'react';
import Logo from './Logo';

/** Logo, title and subtitle block shared by the authentication pages. */
const AuthPageHeader = ({ title, subtitle }) => (
  <div className="text-center mb-10">
    <Logo />
    <h1 className="text-[32px] font-[790] leading-[28px] tracking-[-0.04em] text-[#1a1a1a] mb-3 font-['SF_Compact',_system-ui,_sans-serif]">
      {title}
    </h1>
    <p className="text-[15px] text-gray-500 font-medium">{subtitle}</p>
  </div>
);

export default AuthPageHeader;
