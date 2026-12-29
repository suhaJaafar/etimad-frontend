const TONES = {
  zinc: "bg-zinc-100 text-zinc-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
  teal: "bg-teal-50 text-teal-800",
};

export type Tone = keyof typeof TONES;

export default function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs ${TONES[tone]}`}>
      {children}
    </span>
  );
}
