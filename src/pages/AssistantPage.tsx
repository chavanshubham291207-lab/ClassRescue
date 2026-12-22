import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  HelpCircle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Trash2,
} from 'lucide-react';
import { useTimetable } from '../context/TimetableContext';
import { useAuth } from '../context/AuthContext';
import { resolveDisruption } from '../lib/schedulingEngine';
import type { ParsedDisruption, SchedulingResult } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  intent?: 'chat' | 'disruption';
}

const EXAMPLE_PROMPTS = [
  'Hi, how are you?',
  'Patil sir aaj 11 ke baad nahi aayenge.',
  'Patil sir is on leave after 11.',
  'Lab 2 PCs are down today.',
];

export function AssistantPage() {
  const { timetable, teachers, rooms, applyChanges, recordDisruption } = useTimetable();
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am ClassRescue AI. Ask me about today’s timetable in English, Hindi, or Hinglish, or report a faculty/room disruption.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      intent: 'chat',
    },
  ]);
  const [input, setInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceProvider, setVoiceProvider] = useState<'elevenlabs' | 'browser' | ''>('');
  const [error, setError] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [aiMode, setAiMode] = useState<string>('');
  const [result, setResult] = useState<SchedulingResult | null>(null);
  const [currentDisruptionId, setCurrentDisruptionId] = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<Record<string, string>>({});
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<unknown>(null);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  function speakWithBrowser(text: string) {
    if (!('speechSynthesis' in window)) {
      setSpeaking(false);
      setVoiceError('Browser speech synthesis is not supported.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    utterance.lang = hasDevanagari ? 'hi-IN' : 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) => v.lang.startsWith(hasDevanagari ? 'hi' : 'en-IN')) || voices[0];
    if (preferred) utterance.voice = preferred;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setVoiceProvider('browser');
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function speakText(text: string) {
    if (!voiceEnabled || !text.trim()) return;
    stopAudio();
    setVoiceError('');
    try {
      setSpeaking(true);
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!resp.ok) {
        speakWithBrowser(text);
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      setVoiceProvider('elevenlabs');
      audio.onended = () => {
        setSpeaking(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        speakWithBrowser(text);
      };
      await audio.play();
    } catch {
      speakWithBrowser(text);
    }
  }

  function toggleListening() {
    setVoiceError('');
    if (listening && recognitionRef.current) {
      (recognitionRef.current as { stop: () => void }).stop();
      setListening(false);
      return;
    }

    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError('Speech recognition is not supported in this browser. Please type your message.');
      return;
    }

    const recognition = new SpeechRecognition() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: (e: { error: string }) => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput(transcript);
        handleSend(undefined, transcript);
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      setVoiceError(
        event.error === 'not-allowed'
          ? 'Microphone permission denied. Please allow microphone access.'
          : `Voice recognition error: ${event.error}`
      );
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  async function handleSend(e?: React.FormEvent, overrideText?: string) {
    if (e) e.preventDefault();
    const message = (overrideText ?? input).trim();
    if (!message || analyzing) return;

    stopAudio();
    setInput('');
    setAnalyzing(true);
    setError('');
    setResult(null);
    setAppliedSuccess(false);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);

    const timetableContext = [
      `User: ${profile?.full_name || 'Coordinator'} (Role: ${profile?.role || 'coordinator'}${profile?.linkedTeacherName ? `, Faculty: ${profile.linkedTeacherName}` : ''}${profile?.division ? `, Division: ${profile.division}` : ''})`,
      `Timetable:\n${timetable.map((t) => `- ${t.time_slot} | ${t.class_name} | ${t.subject} | ${t.teacher_name} | Room ${t.room_name} (${t.status})`).join('\n')}`,
      `Faculty Free Periods:\n${teachers.map((t) => `- ${t.name}: ${t.free_periods.length > 0 ? t.free_periods.join(', ') : 'None'}`).join('\n')}`,
      `Rooms & Labs Free Periods:\n${rooms.map((r) => `- ${r.name} (${r.room_type}, cap ${r.capacity}): ${r.free_periods.length > 0 ? r.free_periods.join(', ') : 'None'}`).join('\n')}`,
    ].join('\n\n');

    try {
      const resp = await fetch('/api/parse-disruption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          timetableContext,
        }),
      });

      const rawText = await resp.text();
      if (!rawText || !rawText.trim()) {
        throw new Error(`Empty response from server (HTTP ${resp.status}).`);
      }

      const data = JSON.parse(rawText);
      if (!resp.ok) {
        throw new Error(data.error || `Request failed (HTTP ${resp.status}).`);
      }

      setAiMode(data.mode || 'groq_api');

      if (data.intent === 'chat' && data.reply) {
        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          intent: 'chat',
        };
        setMessages((prev) => [...prev, aiMsg]);
        speakText(data.reply);
        return;
      }

      const parsedData: ParsedDisruption = data.parsed;
      const schedResult = resolveDisruption(parsedData, timetable, teachers, rooms);
      setResult(schedResult);

      const draftMap: Record<string, string> = {};
      for (const ch of schedResult.proposedChanges) {
        draftMap[ch.timetableId] = ch.announcement;
      }
      setAnnouncements(draftMap);

      const summaryText =
        schedResult.status === 'SOLUTION_FOUND'
          ? `${schedResult.message} Please review and confirm the proposed rescue below.`
          : schedResult.message;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: summaryText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          intent: 'disruption',
        },
      ]);
      speakText(summaryText);

      const statusMap: Record<SchedulingResult['status'], 'pending' | 'no_solution' | 'clarification_needed'> = {
        SOLUTION_FOUND: 'pending',
        NO_VALID_SOLUTION: 'no_solution',
        NO_AFFECTED_CLASSES: 'pending',
        CLARIFICATION_NEEDED: 'clarification_needed',
      };

      const dispId = await recordDisruption({
        raw_message: message,
        resource_type: parsedData.resource_type,
        resource_name: parsedData.resource_name || 'Unknown',
        disruption_type: parsedData.disruption_type,
        start_time: parsedData.start_time || 'N/A',
        end_time: parsedData.end_time,
        affected_date: parsedData.affected_date,
        status: statusMap[schedResult.status],
      });
      setCurrentDisruptionId(dispId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleApply() {
    if (!result || result.proposedChanges.length === 0) return;
    setApplying(true);
    setError('');
    const res = await applyChanges(result.proposedChanges, currentDisruptionId, announcements);
    setApplying(false);
    if (!res.success) {
      setError(res.error || 'Failed to apply schedule changes.');
      return;
    }
    setAppliedSuccess(true);
  }

  function handleClear() {
    stopAudio();
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: 'Conversation cleared. How can I help with today’s timetable?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        intent: 'chat',
      },
    ]);
    setResult(null);
    setError('');
    setVoiceError('');
    setAppliedSuccess(false);
  }

  function handleCopy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">
            AI Voice & Disruption Assistant
          </h1>
          <p className="text-sm text-[#464554] mt-1">
            Chat or speak in English, Hindi, or Hinglish. Powered by Groq + ElevenLabs + deterministic clash validation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {voiceProvider && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#2A14B4]">
              {voiceProvider === 'elevenlabs' ? 'Voice: ElevenLabs' : 'Voice: Browser Voice'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              if (speaking) stopAudio();
              setVoiceEnabled((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D5D9E4] bg-white text-xs font-semibold text-[#0B1C30] hover:bg-[#F3F6FC]"
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4 text-[#2A14B4]" /> : <VolumeX className="w-4 h-4 text-[#777586]" />}
            <span>{voiceEnabled ? 'Voice On' : 'Voice Muted'}</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D5D9E4] bg-white text-xs font-semibold text-[#464554] hover:bg-[#F3F6FC]"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="bg-white rounded-xl border border-[#D5D9E4] shadow-sm p-5 space-y-4 max-h-[380px] overflow-y-auto">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-[#2A14B4] text-white rounded-br-sm'
                  : 'bg-[#F3F6FC] text-[#0B1C30] border border-[#D5D9E4] rounded-bl-sm'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              <p className={`text-[11px] mt-1 ${m.role === 'user' ? 'text-white/70' : 'text-[#464554]'}`}>
                {m.timestamp}
                {m.role === 'assistant' && aiMode ? ` • ${aiMode === 'groq_api' ? 'Groq AI' : 'Fallback'}` : ''}
              </p>
            </div>
          </div>
        ))}

        {analyzing && (
          <div className="flex items-center gap-2 text-xs text-[#2A14B4] font-medium">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Thinking...</span>
          </div>
        )}
      </div>

      {/* Voice / Input Controls */}
      <div className="bg-white rounded-xl border border-[#D5D9E4] p-4 shadow-sm space-y-3">
        {(listening || speaking) && (
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#EEF2FF] text-[#2A14B4] text-xs font-semibold">
            <span>{listening ? 'Listening... Speak now' : 'Speaking response...'}</span>
            {speaking && (
              <button type="button" onClick={stopAudio} className="underline">
                Stop Audio
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleListening}
            className={`p-3 rounded-lg border transition-colors ${
              listening
                ? 'bg-[#BA1A1A] text-white border-[#BA1A1A]'
                : 'bg-[#F3F6FC] text-[#2A14B4] border-[#D5D9E4] hover:bg-[#EEF2FF]'
            }`}
            title={listening ? 'Stop recording' : 'Start voice input'}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ask anything or report a disruption (e.g. "Patil sir is on leave after 11.")'
            className="flex-1 px-4 py-3 rounded-lg border border-[#D5D9E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#2A14B4]/20 focus:border-[#2A14B4]"
          />

          <button
            type="submit"
            disabled={analyzing || !input.trim()}
            className="px-5 py-3 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#464554]">Try:</span>
          {EXAMPLE_PROMPTS.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => handleSend(undefined, ex)}
              className="text-xs px-3 py-1.5 rounded-full bg-[#F3F6FC] hover:bg-[#EEF2FF] text-[#2A14B4] font-medium border border-[#D5D9E4]"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {voiceError && (
        <div className="p-3 rounded-xl bg-[#FEF3C7] text-[#78350F] text-xs font-medium">{voiceError}</div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-[#FFDAD6] text-[#93000A] text-sm flex items-center gap-2">
          <XCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result?.status === 'CLARIFICATION_NEEDED' && (
        <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl p-5 flex items-start gap-3 text-[#78350F]">
          <HelpCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-sm">Clarification Needed</h3>
            <p className="text-sm mt-1">{result.message}</p>
          </div>
        </div>
      )}

      {result?.status === 'NO_VALID_SOLUTION' && (
        <div className="bg-[#FFDAD6] border border-[#FFB4AB] rounded-xl p-5 text-[#93000A] space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <XCircle className="w-5 h-5" />
            <span>NO VALID SOLUTION</span>
          </div>
          <p className="text-sm">{result.message}</p>
        </div>
      )}

      {result?.status === 'SOLUTION_FOUND' && (
        <div className="space-y-4">
          {result.proposedChanges.map((ch) => (
            <div key={ch.timetableId} className="bg-white rounded-xl border border-[#D5D9E4] p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#2A14B4]">Proposed Rescue</span>
                  <h3 className="font-display text-lg font-semibold text-[#0B1C30]">
                    {ch.className} — {ch.subject}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#14532D]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Teacher: Pass
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#14532D]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Class: Pass
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#14532D]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Room: Pass
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#F3F6FC] border border-[#D5D9E4] text-sm">
                  <p className="text-xs font-semibold uppercase text-[#464554] mb-1">Before</p>
                  <p>Time: <span className="font-mono-code">{ch.oldTimeSlot}</span> • {ch.oldTeacher} • Room {ch.oldRoom}</p>
                </div>
                <div className="p-4 rounded-lg bg-[#EEF2FF] border border-[#C3C0FF] text-sm">
                  <p className="text-xs font-semibold uppercase text-[#2A14B4] mb-1">After (Proposed)</p>
                  <p className="font-semibold text-[#2A14B4]">Time: <span className="font-mono-code">{ch.newTimeSlot}</span> • {ch.newTeacher} • Room {ch.newRoom}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#D5D9E4] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#464554]">Student Announcement (Draft)</label>
                  <button
                    type="button"
                    onClick={() => handleCopy(ch.timetableId, announcements[ch.timetableId] ?? ch.announcement)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0051D5] hover:underline"
                  >
                    {copiedId === ch.timetableId ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy Notice</>}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={announcements[ch.timetableId] ?? ch.announcement}
                  onChange={(e) => setAnnouncements((prev) => ({ ...prev, [ch.timetableId]: e.target.value }))}
                  className="w-full p-3 rounded-lg border border-[#D5D9E4] text-sm"
                />
              </div>
            </div>
          ))}

          {appliedSuccess ? (
            <div className="p-4 rounded-xl bg-[#DCFCE7] text-[#14532D] text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <span>Timetable updated successfully!</span>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleApply}
                disabled={applying}
                className="px-5 py-2.5 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white font-semibold text-sm disabled:opacity-60"
              >
                {applying ? 'Applying...' : 'Apply Changes'}
              </button>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-5 py-2.5 rounded-lg bg-white border border-[#D5D9E4] text-[#0B1C30] font-semibold text-sm"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
