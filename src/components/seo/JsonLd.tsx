import React from 'react';

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // Static JSON-LD serialized safely without raw user HTML
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
