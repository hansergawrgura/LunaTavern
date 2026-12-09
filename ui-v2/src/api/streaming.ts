/**
 * SSE streaming client for SillyTavern chat-completions generation.
 */

import { ApiError, ensureCsrfToken } from './client';
import type { GenerationParams } from '../types/api';

export interface StreamChunkUpdate {
  text: string;
  reasoning: string;
  done: boolean;
}

interface SseDeltaResult {
  textDelta: string;
  reasoningDelta: string;
  done: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Extracts incremental text and reasoning deltas from OpenAI, OpenRouter,
 * DeepSeek, Anthropic, and generic SSE JSON frames.
 */
function extractSseDelta(parsed: unknown): SseDeltaResult {
  if (!isRecord(parsed)) {
    return { textDelta: '', reasoningDelta: '', done: false };
  }

  let textDelta = '';
  let reasoningDelta = '';
  let done = false;

  // OpenAI / OpenRouter / DeepSeek chat completion chunks
  if (Array.isArray(parsed.choices) && parsed.choices.length > 0) {
    const choice = parsed.choices[0];
    if (isRecord(choice)) {
      if (isRecord(choice.delta)) {
        if (typeof choice.delta.content === 'string') {
          textDelta += choice.delta.content;
        }
        if (typeof choice.delta.reasoning_content === 'string') {
          reasoningDelta += choice.delta.reasoning_content;
        } else if (typeof choice.delta.reasoning === 'string') {
          reasoningDelta += choice.delta.reasoning;
        }
      } else if (typeof choice.text === 'string') {
        textDelta += choice.text;
      } else if (isRecord(choice.message) && typeof choice.message.content === 'string') {
        textDelta += choice.message.content;
      }

      if (choice.finish_reason !== undefined && choice.finish_reason !== null) {
        done = true;
      }
    }
  }

  // Anthropic SSE stream events
  if (parsed.type === 'content_block_delta' && isRecord(parsed.delta)) {
    if (typeof parsed.delta.text === 'string') {
      textDelta += parsed.delta.text;
    }
    if (typeof parsed.delta.thinking === 'string') {
      reasoningDelta += parsed.delta.thinking;
    }
  } else if (parsed.type === 'message_stop') {
    done = true;
  }

  // Generic / fallback single-line payload
  if (!textDelta && !Array.isArray(parsed.choices)) {
    if (typeof parsed.content === 'string') {
      textDelta += parsed.content;
    } else if (typeof parsed.text === 'string') {
      textDelta += parsed.text;
    }
  }
  if (!reasoningDelta && !Array.isArray(parsed.choices)) {
    if (typeof parsed.reasoning_content === 'string') {
      reasoningDelta += parsed.reasoning_content;
    } else if (typeof parsed.reasoning === 'string') {
      reasoningDelta += parsed.reasoning;
    }
  }

  return { textDelta, reasoningDelta, done };
}

/**
 * Streams a chat completion response from `POST /api/backends/chat-completions/generate`.
 */
export async function streamChatCompletion(params: {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  generation: GenerationParams;
  model?: string;
  chatCompletionSource?: string;
  signal: AbortSignal;
  onChunk: (update: StreamChunkUpdate) => void;
}): Promise<StreamChunkUpdate> {
  const requestBody = JSON.stringify({
    stream: true,
    messages: params.messages,
    temperature: params.generation.temperature,
    top_p: params.generation.topP,
    max_tokens: params.generation.maxTokens,
    chat_completion_source: params.chatCompletionSource ?? 'openai',
    model: params.model,
  });

  const executeRequest = async (csrfToken: string): Promise<Response> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
    return fetch('/api/backends/chat-completions/generate', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: requestBody,
      signal: params.signal,
    });
  };

  let token = await ensureCsrfToken();
  let response = await executeRequest(token);

  if (response.status === 403) {
    token = await ensureCsrfToken(true);
    response = await executeRequest(token);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new ApiError(
      response.status,
      body,
      `Streaming generation failed (${response.status})`,
    );
  }

  let accumulatedText = '';
  let accumulatedReasoning = '';

  const processLine = (rawLine: string): boolean => {
    const line = rawLine.trim();
    if (!line || line.startsWith(':') || line.startsWith('event:')) {
      return false;
    }

    if (!line.startsWith('data:')) {
      return false;
    }

    const dataPayload = line.slice(5).trim();
    if (!dataPayload) {
      return false;
    }

    if (dataPayload === '[DONE]') {
      return true;
    }

    try {
      const parsed = JSON.parse(dataPayload) as unknown;
      const delta = extractSseDelta(parsed);
      if (delta.textDelta || delta.reasoningDelta) {
        accumulatedText += delta.textDelta;
        accumulatedReasoning += delta.reasoningDelta;
        params.onChunk({
          text: accumulatedText,
          reasoning: accumulatedReasoning,
          done: false,
        });
      }
      return delta.done;
    } catch {
      // Ignore malformed/partial heartbeat JSON payloads.
      return false;
    }
  };

  if (!response.body) {
    const fallbackText = await response.text();
    for (const line of fallbackText.split('\n')) {
      processLine(line);
    }
    const finalUpdate: StreamChunkUpdate = {
      text: accumulatedText,
      reasoning: accumulatedReasoning,
      done: true,
    };
    params.onChunk(finalUpdate);
    return finalUpdate;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let sawDone = false;

  try {
    while (!sawDone) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (processLine(line)) {
          sawDone = true;
          break;
        }
      }
    }

    if (!sawDone) {
      buffer += decoder.decode();
      if (buffer.trim()) {
        for (const line of buffer.split('\n')) {
          if (processLine(line)) {
            break;
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  const finalUpdate: StreamChunkUpdate = {
    text: accumulatedText,
    reasoning: accumulatedReasoning,
    done: true,
  };
  params.onChunk(finalUpdate);
  return finalUpdate;
}
