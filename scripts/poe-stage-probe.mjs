#!/usr/bin/env node
/**
 * Sends one real source_analysis-shaped request to Poe and prints the raw reply,
 * so we can see exactly what the model returns when the pipeline reports
 * "Poe returned invalid stage_response JSON after repair attempt."
 *
 * Usage: POE_API_KEY=... POE_BOT=claude-sonnet-4.6 node scripts/poe-stage-probe.mjs
 */

const apiKey = process.env.POE_API_KEY;
const bot = process.env.POE_BOT ?? 'claude-sonnet-4.6';
const apiUrl = process.env.POE_API_URL ?? 'https://api.poe.com/v1/chat/completions';

if (!apiKey) {
  console.error('POE_API_KEY is required.');
  process.exit(1);
}

const prompt = JSON.stringify(
  {
    stageName: 'source_analysis',
    project: { title: 'Probe', sourceLanguageCode: 'sv', targetLanguageCode: 'en' },
    sourceSegments: [
      {
        index: 0,
        text: 'Läder över en svart tröja med hög krage. Fler fåror än Lez mindes klättrade fram över hjässan och de grågröna fjällen. Spjutspetsen från hans halsband doppades i ljuset. När han närmade sig lyfte Jakr förvånat blicken.',
      },
    ],
    instructions: [
      'Analyze each source segment before translation.',
      'Return one JSON object per source segment, in source order, with the index and concise analysis text.',
      'Call out tone, imagery, locked terms, and any obvious QA risks.',
    ],
  },
  null,
  2,
);

const response = await fetch(apiUrl, {
  method: 'POST',
  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: bot,
    temperature: 0,
    messages: [
      {
        role: 'system',
        content:
          'You are a literary translation engine for Swedish fiction. Return only strict JSON.',
      },
      { role: 'user', content: prompt },
    ],
  }),
});

console.log('status:', response.status, response.statusText);

const payload = await response.json();
const choice = payload.choices?.[0];

console.log('finish_reason:', choice?.finish_reason);
console.log(
  'content type:',
  Array.isArray(choice?.message?.content) ? 'array' : typeof choice?.message?.content,
);
console.log('---- raw content ----');
console.log(
  typeof choice?.message?.content === 'string'
    ? choice.message.content
    : JSON.stringify(choice?.message?.content, null, 2),
);
