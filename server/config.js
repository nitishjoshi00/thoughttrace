// Everything that differs between my laptop, the tests and Render lives here.
require('dotenv').config();

// Free models come and go. In December 2026 the one this app was built on had quietly left the catalogue, and the AI was dead.
// So there is a list: the first model that answers is used, and one that is gone gets skipped for a while.
// Any service that speaks the OpenAI format works, and a second one can be added with three settings.
const NVIDIA = [
  { model: 'qwen/qwen4-35b-a3b', extra: { chat_template_kwargs: { enable_thinking: false } } },
  { model: 'google/gemma-3-12b-it' },
  { model: 'z-ai/glm-5.3-flash', extra: { chat_template_kwargs: { enable_thinking: false } } }
];
const providers = [
  ...(process.env.NVIDIA_MODEL ? [{ model: process.env.NVIDIA_MODEL }, ...NVIDIA] : NVIDIA).map((m) => ({
    ...m,
    baseURL: 'https://integrate.api.nvidia.com/v1',
    key: process.env.NVIDIA_API_KEY
  })),
  { model: process.env.AI2_MODEL, baseURL: process.env.AI2_BASE_URL, key: process.env.AI2_API_KEY }
].filter((p) => p.key && p.baseURL && p.model);

module.exports = {
  port: process.env.PORT || 3001,
  databaseUrl: process.env.DATABASE_URL,
  // Comma separated. Empty means that every website may call the API.
  origins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  providers
};
