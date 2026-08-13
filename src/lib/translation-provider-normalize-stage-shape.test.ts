/** @jest-environment node */

export {};

const ORIGINAL_ENV = process.env;

type PoeMockPayload = {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
};

function mockPoeResponse(content: string): PoeMockPayload {
  return {
    choices: [{ message: { content } }],
  };
}

async function loadUtilsModule() {
  jest.resetModules();

  return import('./translation-provider-utils');
}

describe('translation-provider-normalize stage shape', () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
    delete process.env.POE_BOT;
    delete process.env.POE_API_URL;

    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      writable: true,
      value: jest.fn(),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = ORIGINAL_ENV;
  });

  it('normalizes a single stage object with translation text into one segment', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            index: 0,
            translation: 'Single object payload',
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('faithful_translation', 'prompt');

    expect(segments).toEqual([{ index: 0, text: 'Single object payload' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('normalizes a single stage object with voice_adapted_text into one segment', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            index: 0,
            voice_adapted_text: 'Voice adapted payload',
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('voice_adaptation', 'prompt');

    expect(segments).toEqual([{ index: 0, text: 'Voice adapted payload' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('normalizes a single stage object with polishedText into one segment', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            index: 0,
            polishedText: 'Polished payload',
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('polish_pass', 'prompt');

    expect(segments).toEqual([{ index: 0, text: 'Polished payload' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('normalizes an object keyed by index into ordered segments', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            0: {
              index: 0,
              voice_adapted_text: 'Voice adapted payload 0',
            },
            1: {
              index: 1,
              voice_adapted_text: 'Voice adapted payload 1',
            },
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('voice_adaptation', 'prompt');

    expect(segments).toEqual([
      { index: 0, text: 'Voice adapted payload 0' },
      { index: 1, text: 'Voice adapted payload 1' },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('normalizes Poe results arrays into stage segments without repair', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            results: [
              { index: 0, text: 'Result payload 0' },
              { index: 1, text: 'Result payload 1' },
            ],
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('faithful_translation', 'prompt');

    expect(segments).toEqual([
      { index: 0, text: 'Result payload 0' },
      { index: 1, text: 'Result payload 1' },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('normalizes repaired stage_response wrappers that contain Poe results arrays', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            stage_response: {
              results: [
                { index: 0, polished: 'Result payload 0' },
                { index: 1, polished: 'Result payload 1' },
              ],
            },
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('polish_pass', 'prompt');

    expect(segments).toEqual([
      { index: 0, text: 'Result payload 0' },
      { index: 1, text: 'Result payload 1' },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('flattens a structured analysis object into segment text without a repair pass', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          JSON.stringify({
            segments: [
              {
                index: 0,
                analysis: {
                  tone: 'Restrained and cold',
                  imagery: ['grey-green fells', 'spear point'],
                  locked_terms: { Lez: 'Lez' },
                },
              },
            ],
          }),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('source_analysis', 'prompt');

    expect(segments).toEqual([
      {
        index: 0,
        text: 'tone: Restrained and cold\nimagery: grey-green fells; spear point\nlocked terms: Lez: Lez',
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('picks the payload block when a reasoning preamble contains its own braces', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          [
            'Let me plan the shape first: {"plan": "one entry per segment"}',
            JSON.stringify({ segments: [{ index: 0, text: 'Analysed segment 0' }] }),
          ].join('\n\n'),
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('source_analysis', 'prompt');

    expect(segments).toEqual([{ index: 0, text: 'Analysed segment 0' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps braces inside translated prose from breaking JSON extraction', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () =>
        mockPoeResponse(
          `Here is the result:\n${JSON.stringify({
            segments: [{ index: 0, text: 'He read the sigil {ᛉ} aloud.' }],
          })}`,
        ),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('source_analysis', 'prompt');

    expect(segments).toEqual([{ index: 0, text: 'He read the sigil {ᛉ} aloud.' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('recovers the production reply that previously fell back to local text', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const { poeSourceAnalysisReply } = await import('./__fixtures__/poe-source-analysis-reply');
    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => mockPoeResponse(poeSourceAnalysisReply),
    } as unknown as Response);

    const utils = await loadUtilsModule();
    const segments = await utils.parseStageResponse('source_analysis', 'prompt');

    expect(segments).toHaveLength(1);
    expect(segments[0].index).toBe(0);
    expect(segments[0].text).toContain('tone: Cool, restrained, slightly menacing.');
    expect(segments[0].text).toContain('term: fjällen');
    expect(segments[0].text).toContain("risk: Polysemy of 'fjäll'");
    // No repair pass: the reply is understood on the first read.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a truncated Poe response instead of attempting a repair pass', async () => {
    process.env.AI_PROVIDER = 'poe';
    process.env.POE_API_KEY = 'test-poe-key';

    const fetchMock = jest.mocked(globalThis.fetch);

    fetchMock.mockResolvedValue({
      ok: true,
      json: () => ({
        choices: [
          {
            message: { content: '{"segments":[{"index":0,"text":"Half a sen' },
            finish_reason: 'length',
          },
        ],
      }),
    } as unknown as Response);

    const utils = await loadUtilsModule();

    await expect(utils.parseStageResponse('source_analysis', 'prompt')).rejects.toThrow(
      /finish_reason=length/,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
