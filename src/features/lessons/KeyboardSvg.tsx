'use client';

import React from 'react';
import {
  FINGER_COLORS,
  KEYBOARD_ROWS,
  type FingerId,
} from '@/features/lessons/schema';
import { useApp } from '@/components/providers/AppProvider';

interface KeyboardSvgProps {
  language: 'fa' | 'en' | 'mixed';
  activeChar?: string;
  targetKeys?: string[];
  fingerMap?: Record<string, FingerId>;
}

/**
 * Purely data-driven SVG keyboard rendered from KEYBOARD_ROWS and fingerMap.
 */
export function KeyboardSvg({
  language,
  activeChar,
  targetKeys = [],
  fingerMap = {},
}: KeyboardSvgProps) {
  const { t } = useApp();
  const keyUnit = 52;
  const gap = 6;
  const rowHeight = 46;
  const padX = 12;
  const padY = 12;

  const normalizedActive = activeChar?.toLowerCase() ?? '';
  const activeFinger: FingerId | undefined = activeChar
    ? fingerMap[activeChar] ??
      KEYBOARD_ROWS.flat().find(
        (k) =>
          k.labelFa === activeChar ||
          k.labelEn.toLowerCase() === normalizedActive ||
          (activeChar === ' ' && k.code === 'Space')
      )?.finger
    : undefined;

  const maxUnits = 14.85;
  const svgWidth = Math.round(padX * 2 + maxUnits * (keyUnit + gap));
  const svgHeight = padY * 2 + KEYBOARD_ROWS.length * (rowHeight + gap) - gap;

  return (
    <div className="w-full space-y-2.5" dir="ltr">
      <div className="w-full overflow-x-auto rounded-[14px] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="mx-auto block w-full max-w-[780px] h-auto select-none"
          role="img"
          aria-label={t.lessons.fingerGuide}
        >
          {KEYBOARD_ROWS.map((row, rowIdx) => {
            const totalRowUnits = row.reduce((acc, k) => acc + (k.width ?? 1), 0);
            const rowPixelWidth =
              totalRowUnits * keyUnit + (row.length - 1) * gap;
            let cursorX = (svgWidth - rowPixelWidth) / 2;
            const y = padY + rowIdx * (rowHeight + gap);

            return row.map((keySpec) => {
              const widthUnits = keySpec.width ?? 1;
              const w = widthUnits * keyUnit + (widthUnits - 1) * gap;
              const x = cursorX;
              cursorX += w + gap;

              const isNextKey =
                (activeChar === ' ' && keySpec.code === 'Space') ||
                (activeChar &&
                  (keySpec.labelFa === activeChar ||
                    keySpec.labelEn.toLowerCase() === normalizedActive));

              const isTargetKey = targetKeys.some(
                (tk) =>
                  tk === keySpec.labelFa ||
                  tk.toLowerCase() === keySpec.labelEn.toLowerCase() ||
                  (tk === ' ' && keySpec.code === 'Space')
              );

              const fingerColor = FINGER_COLORS[keySpec.finger];
              const fill = isNextKey
                ? '#FF7A1A'
                : isTargetKey
                  ? 'var(--brand-orange-soft)'
                  : 'var(--surface)';
              const stroke = isNextKey
                ? '#E8650B'
                : isTargetKey
                  ? fingerColor
                  : 'var(--border)';
              const textColor = isNextKey ? '#FFFFFF' : 'var(--text)';
              const primaryLabel =
                language === 'en' ? keySpec.labelEn : keySpec.labelFa;

              return (
                <g key={keySpec.code}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={rowHeight}
                    rx={8}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isNextKey || isTargetKey ? 2 : 1}
                  />
                  {/* Finger indicator dot on target/home keys */}
                  {(isTargetKey || keySpec.isHome) && (
                    <circle
                      cx={x + w - 9}
                      cy={y + 9}
                      r={3}
                      fill={isNextKey ? '#FFFFFF' : fingerColor}
                    />
                  )}
                  <text
                    x={x + w / 2}
                    y={y + rowHeight / 2 + 5}
                    textAnchor="middle"
                    fill={textColor}
                    fontSize={keySpec.code === 'Space' ? 12 : 14}
                    fontWeight={isNextKey ? 700 : 500}
                  >
                    {primaryLabel}
                  </text>
                  {language !== 'en' &&
                    keySpec.labelEn !== keySpec.labelFa &&
                    keySpec.code.startsWith('Key') && (
                      <text
                        x={x + 9}
                        y={y + 13}
                        fill={isNextKey ? 'rgba(255,255,255,0.85)' : 'var(--text-muted)'}
                        fontSize={9}
                      >
                        {keySpec.labelEn}
                      </text>
                    )}
                </g>
              );
            });
          })}
        </svg>
      </div>

      {activeFinger && (
        <div
          dir={t.brand === 'تایپلی' ? 'rtl' : 'ltr'}
          className="flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: FINGER_COLORS[activeFinger] }}
            aria-hidden="true"
          />
          <span>
            {t.lessons.fingerGuide}:{' '}
            <strong className="text-[var(--text)]">
              {t.lessons.fingers[activeFinger]}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
