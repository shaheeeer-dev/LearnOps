'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { io, Socket } from 'socket.io-client';
import { getStoredToken } from '@/lib/api';
import { validateLab, stopLab } from '@/lib/api';
import type { ValidationTask } from '@/lib/types';
import '@xterm/xterm/css/xterm.css';

interface LabTerminalProps {
  lessonSlug: string;
  sessionId: string | null;
  containerId: string | null;
  onLabComplete: () => void;
  onSessionEnd: () => void;
}

export function LabTerminal({
  lessonSlug,
  sessionId,
  containerId,
  onLabComplete,
  onSessionEnd,
}: LabTerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationOutput, setValidationOutput] = useState<string | null>(null);
  const [tasks, setTasks] = useState<ValidationTask[]>([]);
  const [passed, setPassed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!terminalRef.current || !sessionId || !containerId) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#34d399',
        selectionBackground: '#065f46',
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();
    xtermRef.current = term;
    fitRef.current = fitAddon;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';
    const token = getStoredToken();
    const socket = io(wsUrl, { auth: { token } });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join-lab', { sessionId, containerId });
    });

    socket.on('connected', () => {
      term.writeln('\r\n\x1b[32mConnected to lab environment.\x1b[0m');
      term.writeln(`Lesson: ${lessonSlug}\r\n`);
    });

    socket.on('output', (data: string) => {
      term.write(data);
    });

    socket.on('error', (err: { message: string }) => {
      term.writeln(`\r\n\x1b[31mError: ${err.message}\x1b[0m`);
    });

    socket.on('lab-ended', () => {
      term.writeln('\r\n\x1b[33mLab session ended.\x1b[0m');
      onSessionEnd();
    });

    term.onData((data) => {
      socket.emit('input', { sessionId, input: data });
    });

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.emit('leave-lab', { sessionId });
      socket.disconnect();
      term.dispose();
    };
  }, [sessionId, containerId, lessonSlug, onSessionEnd]);

  const handleValidate = async () => {
    if (!sessionId) return;
    setValidating(true);
    setValidationOutput(null);
    setTasks([]);
    setPassed(null);
    try {
      const result = await validateLab(sessionId);
      setValidationOutput(result.output);
      setTasks(result.tasks);
      setPassed(result.passed);
      if (result.passed) {
        onLabComplete();
      }
    } catch (err) {
      setValidationOutput(err instanceof Error ? err.message : 'Validation failed');
    } finally {
      setValidating(false);
    }
  };

  const handleStop = async () => {
    if (!sessionId) return;
    try {
      await stopLab(sessionId);
      onSessionEnd();
    } catch {
      onSessionEnd();
    }
  };

  if (!sessionId || !containerId) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/30 text-zinc-500">
        Start the lab to open the terminal
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
          <span className="text-xs font-medium text-zinc-400">Lab Terminal</span>
          <div className="flex gap-2">
            <button
              onClick={handleValidate}
              disabled={validating}
              className="rounded bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {validating ? 'Checking...' : 'Check Solution'}
            </button>
            <button
              onClick={handleStop}
              className="rounded border border-zinc-700 px-3 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
            >
              Stop Lab
            </button>
          </div>
        </div>
        <div ref={terminalRef} className="h-80 p-2" />
      </div>

      {validationOutput && (
        <div
          className={`rounded-xl border p-4 ${
            passed ? 'border-emerald-800 bg-emerald-950/20' : 'border-zinc-800 bg-zinc-900/50'
          }`}
        >
          {passed !== null && (
            <p
              className={`mb-3 font-semibold ${passed ? 'text-emerald-400' : 'text-amber-400'}`}
            >
              {passed ? 'Lab Complete!' : 'Some tasks failed — keep trying'}
            </p>
          )}
          {tasks.length > 0 && (
            <ul className="mb-3 space-y-1">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className={`text-sm ${task.passed ? 'text-emerald-400' : 'text-red-400'}`}
                >
                  {task.passed ? '✓' : '✗'} {task.description}: {task.message}
                </li>
              ))}
            </ul>
          )}
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-xs text-zinc-400">
            {validationOutput}
          </pre>
        </div>
      )}
    </div>
  );
}
