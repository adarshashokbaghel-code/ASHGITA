const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

interface RomanNumeralProps {
  value: number;
  className?: string;
}

export function RomanNumeral({ value, className }: RomanNumeralProps) {
  const numeral = ROMAN_NUMERALS[value - 1] ?? String(value);

  return (
    <span
      className={`font-[family-name:var(--font-display)] text-2xl text-primary ${className ?? ""}`}
    >
      {numeral}
    </span>
  );
}
