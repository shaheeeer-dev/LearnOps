'use client';

import { RefObject } from 'react';

interface TerminalOutputProps {
  terminalRef: RefObject<HTMLDivElement | null>;
}

export function TerminalOutput({ terminalRef }: TerminalOutputProps) {
  return <div ref={terminalRef} className="h-full w-full" />;
}