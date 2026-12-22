import { analyzeMessageWithGroq, type AssistantAnalysis } from './groqService';

export type AgentName =
  | 'TimetableAgent'
  | 'FacultyManagementAgent'
  | 'ClassroomAllocationAgent'
  | 'AttendanceIntelligenceAgent'
  | 'CampusVoiceAssistantAgent'
  | 'NotificationAgent';

export interface OrchestratorResult {
  selectedAgent: AgentName;
  reasoning: string;
  analysis: AssistantAnalysis;
}

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxPerMinute = 30): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMinute) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function selectAgent(message: string): { agent: AgentName; reasoning: string } {
  const lower = message.toLowerCase();
  if (lower.includes('attendance') || lower.includes('75%') || lower.includes('shortage')) {
    return {
      agent: 'AttendanceIntelligenceAgent',
      reasoning: 'Detected attendance or threshold query.',
    };
  }
  if (lower.includes('room') || lower.includes('lab') || lower.includes('book') || lower.includes('301') || lower.includes('302') || lower.includes('303')) {
    return {
      agent: 'ClassroomAllocationAgent',
      reasoning: 'Detected classroom or laboratory allocation query.',
    };
  }
  if (lower.includes('leave') || lower.includes('absent') || lower.includes('sir') || lower.includes('faculty') || lower.includes('teacher')) {
    return {
      agent: 'FacultyManagementAgent',
      reasoning: 'Detected faculty availability or absence report.',
    };
  }
  if (lower.includes('notice') || lower.includes('announce') || lower.includes('notify')) {
    return {
      agent: 'NotificationAgent',
      reasoning: 'Detected campus announcement or notification request.',
    };
  }
  if (lower.includes('timetable') || lower.includes('schedule') || lower.includes('lecture') || lower.includes('class')) {
    return {
      agent: 'TimetableAgent',
      reasoning: 'Detected timetable or lecture query.',
    };
  }
  return {
    agent: 'CampusVoiceAssistantAgent',
    reasoning: 'General conversational or multilingual campus query.',
  };
}

export async function runOrchestrator(
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
  timetableContext?: string
): Promise<OrchestratorResult> {
  const { agent, reasoning } = selectAgent(message);
  const analysis = await analyzeMessageWithGroq(message, history, timetableContext);
  return {
    selectedAgent: agent,
    reasoning,
    analysis,
  };
}
