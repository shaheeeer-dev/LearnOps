'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { io, Socket } from 'socket.io-client';

import {
  getStoredToken,
  stopLab,
  validateLab,
} from '@/lib/api';

import type { ValidationTask } from '@/lib/types';

import { TerminalStatus } from './TerminalStatus';
import { TerminalTasks } from './TerminalTasks';
import { TerminalHeader } from './TerminalHeader';
import { TerminalOutput } from './TerminalOutput';
import { ValidationPanel } from './ValidationPanel';

import '@xterm/xterm/css/xterm.css';

interface Props {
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
}: Props) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const [validating, setValidating] = useState(false);
  const [tasks, setTasks] = useState<ValidationTask[]>([]);
  const [output, setOutput] = useState('');
  const [passed, setPassed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!terminalRef.current || !sessionId || !containerId) return;

    const fitAddon = new FitAddon();

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, monospace',
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#34d399',
      },
    });

    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();

    const socket = io(
      process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000',
      {
        auth: {
          token: getStoredToken(),
        },
      }
    );

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join-lab', {
        sessionId,
        containerId,
      });
    });

    socket.on('connected', () => {
      term.writeln('\r\n\x1b[32mConnected to lab environment.\x1b[0m');
      term.writeln(`Lesson: ${lessonSlug}\r\n`);
    });

    socket.on('output', (data: string) => {
      term.write(data);
    });

    socket.on('error', (err: { message: string }) => {
      term.writeln(`\r\n\x1b[31m${err.message}\x1b[0m`);
    });

    socket.on('lab-ended', () => {
      term.writeln('\r\n\x1b[33mLab session ended.\x1b[0m');
      onSessionEnd();
    });

    term.onData((data) => {
      socket.emit('input', {
        sessionId,
        input: data,
      });
    });

    const resize = () => fitAddon.fit();

    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);

      socket.emit('leave-lab', {
        sessionId,
      });

      socket.disconnect();

      term.dispose();
    };
  }, [
    sessionId,
    containerId,
    lessonSlug,
    onSessionEnd,
  ]);

  async function handleValidate() {
    if (!sessionId) return;

    setValidating(true);

    try {
      const res = await validateLab(sessionId);

      setOutput(res.output);
      setTasks(res.tasks);
      setPassed(res.passed);

      if (res.passed) {
        onLabComplete();
      }
    } catch (err) {
      setPassed(false);
      setOutput(
        err instanceof Error
          ? err.message
          : 'Validation failed.'
      );
      setTasks([]);
    } finally {
      setValidating(false);
    }
  }

  async function handleStop() {
    if (!sessionId) return;

    try {
      await stopLab(sessionId);
    } finally {
      onSessionEnd();
    }
  }
  
  return (
  <div className="space-y-6">

    <TerminalStatus
      sessionId={sessionId}
      containerId={containerId}
    />

    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">

      <TerminalHeader
        validating={validating}
        onValidate={handleValidate}
        onStop={handleStop}
      />

      <TerminalOutput
        terminalRef={terminalRef}
      />

    </div>

    <TerminalTasks
      tasks={tasks.map(task => task.description)}
      completed={
        tasks
          .filter(task => task.passed)
          .map(task => task.description)
      }
    />

    <ValidationPanel
      tasks={tasks}
      output={output}
      passed={passed}
    />

  </div>
);
}