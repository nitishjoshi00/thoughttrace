// Everything that differs between my laptop, the tests and Render lives here.
require('dotenv').config({ quiet: true });

// Free models come and go. In December 2026 the model this app was built on had left the catalogue and its key was refused,
// and nobody had noticed. So there are several providers, each with a few models. They all speak the OpenAI format,
// which makes a provider nothing more than an address, a key and some names. The first one that answers is used.
// `careful` is for questions where a wrong answer does harm: the model thinks longer before it writes.
// `quick` ones answer in well under a second. Only they may finish a sentence while somebody is writing it.
// `pick` is for the day when all the names are gone: then the provider is asked for its list, and the first names that fit are tried.
const providers = [
  {
    name: 'Groq',
    baseURL: 'https://api.groq.com/openai/v1',
    key: process.env.GROQ_API_KEY,
    models: [
      {
        model: 'openai/gpt-oss-120b',
        extra: { reasoning_effort: 'medium', include_reasoning: false },
        careful: { reasoning_effort: 'high', max_tokens: 5000 }
      },
      { model: 'qwen/qwen3.8-27b', extra: { reasoning_effort: 'none' }, quick: true },
      { model: 'openai/gpt-oss-20b', extra: { reasoning_effort: 'low', include_reasoning: false }, quick: true }
    ],
    pick: /gpt-oss-\d+b$|qwen|llama-\d.*(instruct|versatile|instant)/i
  },
  {
    name: 'OpenRouter',
    baseURL: 'https://openrouter.ai/api/v1',
    key: process.env.OPENROUTER_API_KEY,
    models: [
      { model: 'google/gemma-4-31b-it:free' },
      { model: '~z-ai/glm-latest:free', extra: { reasoning: { effort: 'low', exclude: true } } }, // a name that always means the newest one
      { model: 'nvidia/nemotron-3.5-lightning:free' },
      { model: 'openrouter/free' } // chooses any free model itself
    ],
    pick: /(gemma|glm|nemotron|qwen|llama|gpt-oss).*:free$/i
  },
  {
    name: 'Cloudflare',
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1`,
    key: process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN,
    models: [{ model: '@cf/google/gemma-4-26b-a4b-it' }]
  },
  {
    name: 'NVIDIA NIM',
    baseURL: 'https://integrate.api.nvidia.com/v1',
    key: process.env.NVIDIA_API_KEY,
    models: [{ model: 'qwen/qwen4-35b-a3b', extra: { chat_template_kwargs: { enable_thinking: false } } }, { model: 'google/gemma-3-12b-it' }],
    pick: /(gemma|qwen|nemotron|llama).*(it|instruct|\db)/i
  }
].filter((p) => p.key);

module.exports = {
  // Where the reports go. The key is missing on my laptop, then they only go into the database.
  mail: { key: process.env.RESEND_API_KEY, to: process.env.REPORT_TO || 'nitish.joshi.dev@gmail.com' },
  port: process.env.PORT || 3001,
  // The certificate comes from the settings of the database at Supabase. In one line, \\n stands for a new line.
  database: { url: process.env.DATABASE_URL, ca: process.env.DATABASE_CA?.replaceAll('\\n', '\n') },
  // Comma separated. Empty means that every website may call the API.
  origins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  providers
};
