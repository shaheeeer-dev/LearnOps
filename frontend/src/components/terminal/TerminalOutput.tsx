'use client';

interface TerminalOutputProps {
  terminalRef: React.RefObject<HTMLDivElement | null>;
}

export function TerminalOutput({
  terminalRef,
}: TerminalOutputProps) {
  return (
    <div className="overflow-hidden rounded-b-2xl bg-zinc-950">
      <div
        ref={terminalRef}
        className="h-[500px] p-4"
      />
    </div>
  );
}