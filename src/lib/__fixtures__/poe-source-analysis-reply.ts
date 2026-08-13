/**
 * Verbatim Poe reply (claude-sonnet-4.6, 2026-08-13) that made the production
 * pipeline fall back to local recovery for source_analysis segment 0.
 *
 * It shows the three things the parser has to survive at once:
 * a prose preamble from the bot's web search, a top-level array instead of a
 * `segments` object, a nested `analysis` object instead of a string, and a
 * trailing "Learn more" citation list.
 */
export const poeSourceAnalysisReply = `I'll search for context on the title and character names in parallel to anchor locked terms and world-building vocabulary before analyzing.The web searches confirm translation norms for **fjäll** (scales) and **spjutspetsen** (spear-tip/spearhead) but return no existing publication record for a work titled *Probe* with characters **Lez** and **Jakr**. This is consistent with an original or unpublished manuscript. All analysis is therefore grounded in close reading of the source text and confirmed Swedish lexical evidence.

\`\`\`json
[
  {
    "index": 0,
    "analysis": {
      "summary": "A tight, visually dense opening passage introducing two characters.",
      "tone": "Cool, restrained, slightly menacing.",
      "imagery": {
        "de grågröna fjällen": "'The grey-green scales.' Confirms the figure is reptilian.",
        "lyfte Jakr förvånat blicken": "'Jakr lifted his gaze in surprise.'"
      },
      "locked_terms": [
        {
          "term": "Lez",
          "type": "proper noun – character name",
          "instruction": "Do not translate or alter. Preserve exactly as 'Lez'."
        },
        {
          "term": "fjällen",
          "type": "world-specific noun – reptilian scales",
          "instruction": "Translate consistently as 'scales' (not 'feathers', not 'peaks')."
        }
      ],
      "qa_risks": [
        {
          "risk": "Polysemy of 'fjäll'",
          "detail": "'Fjäll' can mean mountain peak, dandruff, or biological scale."
        }
      ]
    }
  }
]
\`\`\`

---
Learn more:
1. [Swedish literature](https://en.wikipedia.org/wiki/Swedish_literature)
2. [Reptile scale](https://en.wikipedia.org/wiki/Reptile_scale)
`;
