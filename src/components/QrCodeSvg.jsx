import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrCodeSvg({ value, size = 152 }) {
  const [svgMarkup, setSvgMarkup] = useState('');

  useEffect(() => {
    let active = true;
    QRCode.toString(value || 'LIB-QR-DEMO', {
      type: 'svg',
      width: size,
      margin: 1,
      color: {
        dark: '#1E3557',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {
        if (active) setSvgMarkup('');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!svgMarkup) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs text-[#68737D]"
      >
        Generating QR…
      </div>
    );
  }

  return (
    <div
      className="inline-block rounded-lg border border-slate-200 bg-white p-2 shadow-xs"
      style={{ width: size + 16, height: size + 16 }}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
      aria-label={`QR Code for ${value}`}
    />
  );
}
