'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { io, Socket } from 'socket.io-client';

import { getStoredToken, stopLab, validateLab } from '@/lib/api';
import type { ValidationTask } from '@/lib/types';

import { TerminalHeader } from './TerminalHeader';
import { TerminalOutput } from './TerminalOutput';
import { ValidationPanel } from './ValidationPanel';

import '@xterm/xterm/css/xterm.css';

interface Props {
  lessonSlug: string;
  sessionId: string | null;
  containerId: string | null;
  // Whether this terminal's tab is currently the visible one. The component
  // stays mounted while a lab session is active (parent just toggles CSS
  // visibility), so this tells us when to re-fit + tell the backend our
  // real size again after being hidden.
  active?: boolean;
  onLabComplete: (mode?: 'standard' | 'challenge') => void;
  onSessionEnd: () => void;
  /** Called after every validate attempt with the latest per-task results. */
  onTasksUpdate?: (tasks: ValidationTask[]) => void;
}

export function LabTerminal({
  lessonSlug,
  sessionId,
  containerId,
  active = true,
  onLabComplete,
  onSessionEnd,
  onTasksUpdate,
}: Props) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  const [validating, setValidating] = useState(false);
  const [tasks, setTasks] = useState<ValidationTask[]>([]);
  const [output, setOutput] = useState('');
  const [passed, setPassed] = useState<boolean | null>(null);
  const [showValidation, setShowValidation] = useState(false);

  useEffect(() => {
    if (!terminalRef.current || !sessionId || !containerId) return;

    // Initialize xterm
    const fitAddon = new FitAddon();
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#34d399',
        selectionBackground: 'rgba(255, 255, 255, 0.3)',
      },
    });

    term.loadAddon(fitAddon);
    term.open(terminalRef.current);

    termRef.current = term;
    fitAddonRef.current = fitAddon;

    const doFit = () => {
      try {
        fitAddon.fit();
      } catch {
        /* ignore */
      }
    };

    // Wait for the browser to actually paint the container at its real
    // size before fitting, instead of guessing a fixed delay (the old
    // setTimeout(doFit, 50) could fire before layout — e.g. backdrop-blur
    // panels/animations — had settled, so xterm computed cols/rows against
    // a stale size and drifted from what the backend PTY was told).
    requestAnimationFrame(() => requestAnimationFrame(doFit));

    // Socket connection
    const socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000', {
      auth: { token: getStoredToken() },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      doFit();
      socket.emit('join-lab', {
        sessionId,
        containerId,
        cols: term.cols || 80,
        rows: term.rows || 24,
      });
    });

    socket.on('connected', () => {
      term.writeln('\x1b[32mConnected to lab environment.\x1b[0m');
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

    // Keystroke input
    term.onData((data) => {
      socket.emit('input', {
        sessionId,
        input: data,
      });
    });

    // Handle container resize
    const handleResize = () => {
      doFit();
      socket.emit('resize', {
        sessionId,
        containerId,
        cols: term.cols || 80,
        rows: term.rows || 24,
      });
    };

    window.addEventListener('resize', handleResize);

    // Auto-fit on layout changes using ResizeObserver
    let resizeObserver: ResizeObserver | null = null;
    if (terminalRef.current && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(terminalRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      socket.emit('leave-lab', { sessionId });
      socket.disconnect();
      term.dispose();
      termRef.current = null;
      fitAddonRef.current = null;
    };
  }, [sessionId, containerId, lessonSlug, onSessionEnd]);

  // Re-fit and tell the backend our real terminal size whenever this tab
  // becomes the visible one again. The component now stays mounted across
  // tab switches (see lessons/[slug]/page.tsx), so the xterm instance and
  // socket survive — but the container was `display: none` while hidden,
  // so its size needs to be recomputed once it's actually on screen again.
  useEffect(() => {
    if (!active) return;
    const term = termRef.current;
    const fitAddon = fitAddonRef.current;
    const socket = socketRef.current;
    if (!term || !fitAddon || !socket || !sessionId) return;

    requestAnimationFrame(() => {
      try {
        fitAddon.fit();
      } catch {
        /* ignore */
      }
      socket.emit('resize', {
        sessionId,
        containerId,
        cols: term.cols || 80,
        rows: term.rows || 24,
      });
    });
  }, [active, sessionId, containerId]);

  async function handleValidate() {
    if (!sessionId) return;
    setValidating(true);
    try {
      const res = await validateLab(sessionId);
      setOutput(res.output);
      setTasks(res.tasks);
      setPassed(res.passed);

      // Propagate per-task results to parent so it can update live checkmarks
      // in the Lab Objectives panel and Scenarios tab.
      onTasksUpdate?.(res.tasks);

      setShowValidation(true);

      if (res.passed) {
        onLabComplete('standard');
      }
    } catch (err) {
      setPassed(false);
      setOutput(err instanceof Error ? err.message : 'Validation failed.');
      setTasks([]);
      onTasksUpdate?.([]);

      setShowValidation(true);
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
    <div className="relative flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 flex flex-col min-h-0">
        <TerminalHeader
          validating={validating}
          onValidate={handleValidate}
          onStop={handleStop}
        />
        <div className="flex-1 overflow-hidden min-h-0 p-2">
          <TerminalOutput terminalRef={terminalRef} />
        </div>
      </div>

      {showValidation && (

      <ValidationPanel
        tasks={tasks}
        output={output}
        passed={passed}
        onClose={() => setShowValidation(false)}
      />

    )}
    </div>
  );
}