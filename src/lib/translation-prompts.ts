import type { GlossaryEntry, StyleProfile } from './domain';
import { buildGlossaryPromptContext, buildReferencePromptContext } from './reference-material';
import { buildRuntimeReferencePromptContext } from './reference-material-runtime';
import type { TranslationWorkspaceSeed } from './workspace';

type StageSegment = {
  index: number;
  text: string;
};

type StagePromptInput = {
  reference: string;
  project: {
    title: string;
    contentType: TranslationWorkspaceSeed['contentType'];
    sourceLanguageCode: TranslationWorkspaceSeed['sourceLanguageCode'];
    targetLanguageCode: TranslationWorkspaceSeed['targetLanguage']['code'];
    targetLanguageLabel: TranslationWorkspaceSeed['targetLanguage']['label'];
  };
  glossary: GlossaryEntry[];
  stageName: string;
  sourceSegments: StageSegment[];
  previousStages: Record<string, StageSegment[]>;
  instructions: string[];
  styleProfile: StyleProfile;
};

type BuildStageInputArgs = {
  seed: TranslationWorkspaceSeed;
  sourceSegments: string[];
  stageName: string;
  instructions: string[];
  previousStages: Record<string, StageSegment[]>;
};

export async function buildStageInput({
  seed,
  sourceSegments,
  stageName,
  instructions,
  previousStages,
}: BuildStageInputArgs): Promise<string> {
  const runtimeReferenceBlock = await buildRuntimeReferencePromptContext(
    sourceSegments.join('\n\n'),
  );
  const reference =
    runtimeReferenceBlock.length > 0
      ? `${buildReferencePromptContext(seed.styleProfile)}\nRuntime document excerpts:\n${runtimeReferenceBlock}`
      : buildReferencePromptContext(seed.styleProfile);
  const glossaryReference = buildGlossaryPromptContext(seed.glossary);
  const payload: StagePromptInput = {
    reference,
    project: {
      title: seed.title,
      contentType: seed.contentType,
      sourceLanguageCode: seed.sourceLanguageCode,
      targetLanguageCode: seed.targetLanguage.code,
      targetLanguageLabel: seed.targetLanguage.label,
    },
    glossary: seed.glossary,
    stageName,
    styleProfile: seed.styleProfile,
    sourceSegments: sourceSegments.map((segment, index) => ({
      index,
      text: segment,
    })),
    previousStages,
    instructions,
  };

  return JSON.stringify(
    {
      ...payload,
      reference: [reference, glossaryReference].join('\n\n'),
      responseFormat: {
        description:
          'Reply with this JSON object and nothing else. No prose, no markdown fence, no extra keys.',
        schema: {
          segments: [
            {
              index: 'number — the source segment index, one entry per source segment',
              text: 'string — the full stage output for that segment as one plain string',
            },
          ],
        },
        example: {
          segments: [
            { index: 0, text: 'Stage output for segment 0.' },
            { index: 1, text: 'Stage output for segment 1.' },
          ],
        },
      },
      instructions: [
        ...instructions,
        'Return a single JSON object shaped exactly like responseFormat.schema.',
        'The "text" value must always be a plain string. Never nest an object or an array inside it — flatten any structure into one readable string.',
        'Treat locked glossary entries as hard constraints.',
        'If a source segment contains a glossary source term, use the canonical target term exactly as written.',
        'Do not paraphrase locked terminology or replace it with a synonym.',
      ],
    },
    null,
    2,
  );
}

export async function buildQaPrompt(
  seed: TranslationWorkspaceSeed,
  sourceSegments: Array<{
    index: number;
    sourceText: string;
    sourceAnalysis: string;
    finalText: string;
  }>,
): Promise<string> {
  const runtimeReferenceBlock = await buildRuntimeReferencePromptContext(
    sourceSegments.map((segment) => segment.sourceText).join('\n\n'),
  );
  const reference =
    runtimeReferenceBlock.length > 0
      ? `${buildReferencePromptContext(seed.styleProfile)}\nRuntime document excerpts:\n${runtimeReferenceBlock}`
      : buildReferencePromptContext(seed.styleProfile);
  const glossaryReference = buildGlossaryPromptContext(seed.glossary);
  return JSON.stringify(
    {
      reference: [reference, glossaryReference].join('\n\n'),
      project: {
        title: seed.title,
        contentType: seed.contentType,
        sourceLanguageCode: seed.sourceLanguageCode,
        targetLanguageCode: seed.targetLanguage.code,
        targetLanguageLabel: seed.targetLanguage.label,
      },
      glossary: seed.glossary,
      styleProfile: seed.styleProfile,
      sourceSegments,
      responseFormat: {
        description:
          'Reply with this JSON object and nothing else. No prose, no markdown fence, no extra keys.',
        schema: {
          findings: [
            {
              segmentIndex: 'number — the segment the finding applies to',
              severity: 'string — one of info, warning, critical',
              category: 'string — one of the categories named in the instructions',
              issue: 'string — what is wrong',
              suggestion: 'string — optional concrete fix',
            },
          ],
        },
      },
      instructions: [
        'Return a single JSON object shaped exactly like responseFormat.schema, with an empty findings array when nothing is actionable.',
        'Review the final texts against the Swedish source and the reference material.',
        'Check glossary compliance before all other style considerations.',
        'Use the project glossary as the canonical source of translations for named terms and recurring entities.',
        'Return only actionable QA findings.',
        'Be strict about locked terminology, voice drift, tense/aspect drift, image drift, motion image drift, emotional intensity drift, grammar flow, punctuation flow, translation stiffness, family-term naturalness, cultural texture drift, and formatting issues.',
        'Check whether the English tense/aspect changes the emotional logic of the source. Flag cases where hope, expectation, remembered belief, or childlike certainty has become ongoing action or completed fact.',
        'Use category tense_aspect_drift when tense/aspect alters the emotional perspective or immediacy.',
        'Use category image_drift when key sensory or symbolic imagery is weakened, flattened, or unintentionally changed.',
        'Use category motion_image_drift when movement loses directional precision or physical intent.',
        'Use category emotional_intensity_drift when emotional force is flattened by weaker verb choice.',
        'Use category grammar_flow when sentence grammar feels translated and can be tightened without changing tone.',
        'Use category punctuation_flow when punctuation rhythm blocks literary readability.',
        'Use category translation_stiffness when English feels translated rather than native literary prose (literal syntax transfer, awkward collocations, weak literal diction, awkward article/pronoun handling, or accidental melodrama).',
        'Use category family_term_naturalness when literal family terms create awkward English in narration, while preserving emotional distance and perspective.',
        'Use category cultural_texture_drift when socially warm or communal texture is flattened into neutral wording.',
        'Do not file translation_stiffness when phrasing is intentionally stark, ambiguous, or emotionally restrained.',
        'Flag missing glossary source terms, translated variants, and capitalization drift for glossary entries.',
      ],
    },
    null,
    2,
  );
}
