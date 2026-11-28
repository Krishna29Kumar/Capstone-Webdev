import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';

function buildPrompt({ type, content, options }) {
  if (type === 'summary') {
    return `Summarize these study notes as concise bullet points, then list key terms with short definitions. Do not add facts that are not in the notes.\n\n${content}`;
  }

  const formatInstructions = options.format === 'short'
    ? 'Return a numbered list of short-answer questions and answers.'
    : 'Return only a valid JSON array of question objects without markdown wrapping or conversational text. Each object must have: "question" (string), "options" (array of 4 strings), "answerIndex" (0-based integer indicating correct option), and "explanation" (string).';

  return `Create ${options.count || 6} ${options.difficulty || 'medium'} practice questions from the study notes below. ${formatInstructions} Return only the requested content.\n\n${content}`;
}

export async function generate({ type, content, options = {} }) {
  if (!env.aiUrl || !env.aiKey) {
    throw new AppError('Gemini is not configured. Add AI_API_URL and AI_API_KEY to server/.env.', 503, 'AI_NOT_CONFIGURED');
  }

  const prompt = buildPrompt({ type, content, options });
  const apiBase = env.aiUrl.replace(/\/$/, '').replace(/\/models$/, '');
  const endpoint = `${apiBase}/interactions`;

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': env.aiKey,
        },
        body: JSON.stringify({
          model: env.aiModel,
          input: prompt,
          store: false,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const status = response.status;
        let providerCode;
        try {
          const payload = await response.json();
          providerCode = payload.error?.status || payload.error?.code;
        } catch {
          // Keep upstream body private
        }
        if (process.env.NODE_ENV !== 'production') {
          console.error(`[Gemini API Attempt ${attempt}]`, { status, providerCode });
        }

        if (status === 503 && attempt < 3) {
          await new Promise((r) => setTimeout(r, 2000 * attempt));
          continue;
        }

        if (status === 429) {
          throw new AppError('Gemini request limit reached. Wait a little, then retry.', 429, 'AI_RATE_LIMIT');
        }
        if (status === 503) {
          throw new AppError('Gemini is experiencing high demand right now. Please retry in a few moments.', 503, 'AI_BUSY');
        }
        if (status === 401 || status === 403) {
          throw new AppError('Gemini rejected the API key or its permissions. Create a fresh key in AI Studio, update server/.env, and restart the server.', 502, 'AI_KEY_REJECTED');
        }
        if (status === 404) {
          throw new AppError('Gemini could not find this model or endpoint. Check AI_MODEL and AI_API_URL in server/.env.', 502, 'AI_MODEL_NOT_FOUND');
        }
        if (status === 400) {
          throw new AppError('Gemini rejected the request. Check the model setting and try again.', 502, 'AI_REQUEST_REJECTED');
        }
        throw new AppError('Gemini returned an upstream error. Check the server log for its HTTP status.', 502, 'AI_UPSTREAM');
      }

      const data = await response.json();
      const text = (data.output_text || data.steps
        ?.filter(step => step.type === 'model_output')
        .flatMap(step => step.content || [])
        .filter(part => part.type === 'text')
        .map(part => part.text || '')
        .join('\n'))?.trim();

      if (!text) throw new AppError('Gemini returned an empty response', 502, 'AI_EMPTY');
      return { text, prompt, model: data.modelVersion || env.aiModel };
    } catch (error) {
      if (error.name === 'AbortError') {
        if (attempt < 3) {
          continue;
        }
        throw new AppError('The Gemini request timed out. Please retry.', 504, 'AI_TIMEOUT');
      }
      if (error instanceof AppError) throw error;
      lastError = error;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw new AppError('Could not reach Gemini. Check the server connection and API URL.', 502, 'AI_NETWORK');
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError || new AppError('Could not complete Gemini request.', 502, 'AI_UNKNOWN');
}
