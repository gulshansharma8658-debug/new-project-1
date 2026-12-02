import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(
  res: Response,
  err: unknown,
  fallbackMessage: string
) {
  const errorObj = err as { status?: number; code?: number; message?: string };
  let rawMessage = errorObj?.message || '';
  let statusCandidate =
    typeof errorObj?.status === 'number'
      ? errorObj.status
      : typeof errorObj?.code === 'number'
      ? errorObj.code
      : 500;

  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
        message?: string;
      };
      if (parsed?.error?.message) rawMessage = parsed.error.message;
      else if (parsed?.message) rawMessage = parsed.message;
      if (typeof parsed?.error?.code === 'number') {
        statusCandidate = parsed.error.code;
      }
    } catch {
      // Keep original rawMessage if not JSON
    }
  }

  if (
    statusCandidate === 401 ||
    statusCandidate === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|API key not valid/i.test(rawMessage)
  ) {
    res.status(statusCandidate === 401 ? 401 : 403).json({
      error:
        'Gemini API authentication failed or key is invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  if (
    statusCandidate === 429 ||
    /RESOURCE_EXHAUSTED|quota|rate limit|billing/i.test(rawMessage)
  ) {
    res.status(429).json({
      error:
        'Gemini API quota or rate limit reached (HTTP 429). Wait a moment and retry, or verify billing/quota settings in Settings > Secrets.',
    });
    return;
  }

  if (
    statusCandidate === 503 ||
    /UNAVAILABLE|high demand|overloaded/i.test(rawMessage)
  ) {
    res.status(503).json({
      error:
        'Gemini AI is temporarily experiencing high demand (HTTP 503). Please click Retry in a moment.',
    });
    return;
  }

  if (statusCandidate === 404 || /NOT_FOUND/i.test(rawMessage)) {
    res.status(502).json({
      error: `Requested Gemini model (${MODEL_NAME}) was unavailable or returned NOT_FOUND. Verify model access for your API key.`,
    });
    return;
  }

  res
    .status(statusCandidate >= 400 && statusCandidate < 600 ? statusCandidate : 500)
    .json({
      error: rawMessage || fallbackMessage,
    });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const effectiveParams =
    params.config?.responseSchema && !params.config?.thinkingConfig
      ? {
          ...params,
          config: {
            ...params.config,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }
      : params;

  try {
    return await ai.models.generateContent(effectiveParams);
  } catch (err: unknown) {
    const errObj = err as { status?: number; code?: number; message?: string };
    const msg = errObj?.message || '';
    const isTransient =
      errObj?.status === 503 ||
      errObj?.code === 503 ||
      /503|UNAVAILABLE|high demand|overloaded|try again later/i.test(msg);
    if (!isTransient) throw err;
    await new Promise((resolve) => setTimeout(resolve, 900));
    return await ai.models.generateContent(effectiveParams);
  }
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    suggestedTitle: {
      type: Type.STRING,
      description: 'Concise engineering title for the invention concept.',
    },
    suggestedDomain: {
      type: Type.STRING,
      description: 'Primary technical domain (e.g., Clean Energy, MedTech Hardware, Acoustic Sensing, Distributed Systems, Materials Engineering).',
    },
    problemIdentification: {
      type: Type.STRING,
      description: 'Clear articulation of the core bottleneck or unmet need addressed by the idea.',
    },
    rootCauseAnalysis: {
      type: Type.STRING,
      description: 'Underlying physical, systemic, or workflow reasons why existing approaches struggle.',
    },
    targetUsers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Specific engineering teams, operators, clinicians, or end users who would adopt this.',
    },
    possibleSolutions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Distinct architectural or mechanism pathways to explore.',
    },
    technicalFeasibility: {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.STRING,
          description: 'Honest preliminary assessment of engineering viability and physics/software constraints.',
        },
        keyChallenges: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        assumptionsToVerify: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['summary', 'keyChallenges', 'assumptionsToVerify'],
    },
    resourceRequirements: {
      type: Type.OBJECT,
      properties: {
        skillsAndRoles: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        equipmentAndStack: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        estimatedScope: {
          type: Type.STRING,
          description: 'Qualitative R&D effort scope (e.g., Early benchtop prototype, Multi-disciplinary hardware/firmware sprint).',
        },
      },
      required: ['skillsAndRoles', 'equipmentAndStack', 'estimatedScope'],
    },
    developmentRoadmap: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          objective: { type: Type.STRING },
          deliverable: { type: Type.STRING },
        },
        required: ['phase', 'objective', 'deliverable'],
      },
    },
    risksAndLimitations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          risk: { type: Type.STRING },
          impact: { type: Type.STRING },
          mitigation: { type: Type.STRING },
        },
        required: ['risk', 'impact', 'mitigation'],
      },
    },
  },
  required: [
    'suggestedTitle',
    'suggestedDomain',
    'problemIdentification',
    'rootCauseAnalysis',
    'targetUsers',
    'possibleSolutions',
    'technicalFeasibility',
    'resourceRequirements',
    'developmentRoadmap',
    'risksAndLimitations',
  ],
};

const noveltyAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    approximateOverallOverlapPercent: {
      type: Type.INTEGER,
      description: 'Approximate conceptual overlap percentage from 0 to 100. Strictly approximate, never a legal conclusion.',
    },
    evidenceNote: {
      type: Type.STRING,
      description: 'Honest note explaining what reliable evidence was found vs. what remains unverified.',
    },
    similarTechnologies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          sourceUrl: {
            type: Type.STRING,
            description: 'Must be an exact URL from the provided verified grounding sources, or empty string if none.',
          },
          publishedDate: {
            type: Type.STRING,
            description: 'Only include if explicitly known from provided input, otherwise "Date not specified".',
          },
          approximateSimilarityPercent: { type: Type.INTEGER },
          similarities: { type: Type.ARRAY, items: { type: Type.STRING } },
          differences: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'title',
          'description',
          'sourceUrl',
          'publishedDate',
          'approximateSimilarityPercent',
          'similarities',
          'differences',
        ],
      },
    },
    commonFeatures: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    distinctiveFeatures: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    dimensionComparison: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dimension: { type: Type.STRING },
          userApproach: { type: Type.STRING },
          existingBaseline: { type: Type.STRING },
          approximateOverlapPercent: { type: Type.INTEGER },
        },
        required: [
          'dimension',
          'userApproach',
          'existingBaseline',
          'approximateOverlapPercent',
        ],
      },
    },
    innovationGaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          gapTitle: { type: Type.STRING },
          limitationInExisting: { type: Type.STRING },
          suggestedInvestigation: { type: Type.STRING },
        },
        required: ['gapTitle', 'limitationInExisting', 'suggestedInvestigation'],
      },
    },
    improvementOptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          approachTitle: { type: Type.STRING },
          benefits: { type: Type.ARRAY, items: { type: Type.STRING } },
          limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
          tradeoffs: { type: Type.STRING },
        },
        required: ['approachTitle', 'benefits', 'limitations', 'tradeoffs'],
      },
    },
  },
  required: [
    'approximateOverallOverlapPercent',
    'evidenceNote',
    'similarTechnologies',
    'commonFeatures',
    'distinctiveFeatures',
    'dimensionComparison',
    'innovationGaps',
    'improvementOptions',
  ],
};

const designAssistantSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Concise engineering critique of the current conceptual design and subsystem architecture.',
    },
    advantages: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Potential strengths of the proposed configuration (framed as unverified engineering rationale).',
    },
    limitations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key structural, thermal, software, manufacturing, or cost limitations to address.',
    },
    recommendedMaterials: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          targetComponent: { type: Type.STRING },
          materialSuggestion: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['targetComponent', 'materialSuggestion', 'rationale'],
      },
    },
    suggestedComponents: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          purpose: { type: Type.STRING },
          materialOrStack: { type: Type.STRING },
          estimatedCostUsd: { type: Type.INTEGER },
          technicalRequirements: { type: Type.STRING },
        },
        required: [
          'name',
          'purpose',
          'materialOrStack',
          'estimatedCostUsd',
          'technicalRequirements',
        ],
      },
      description: '2-3 candidate subsystems or components that strengthen, protect, or instrument the design.',
    },
    architectureSuggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          blockLabel: { type: Type.STRING },
          blockKind: {
            type: Type.STRING,
            description: 'Must be one of: Input, Processing, Output, Storage, Control',
          },
          rationale: { type: Type.STRING },
        },
        required: ['blockLabel', 'blockKind', 'rationale'],
      },
      description: '2-3 conceptual block diagram stages or feedback loops to improve system architecture.',
    },
    technicalChallenges: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Integration bottlenecks, interface tolerances, or failure modes requiring physical testing.',
    },
    designAssumptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Critical unverified assumptions embedded in the current design.',
    },
  },
  required: [
    'summary',
    'advantages',
    'limitations',
    'recommendedMaterials',
    'suggestedComponents',
    'architectureSuggestions',
    'technicalChallenges',
    'designAssumptions',
  ],
};

const simulationAssistantSchema = {
  type: Type.OBJECT,
  properties: {
    outcomeExplanation: {
      type: Type.STRING,
      description: 'Plain-language explanation of how the adjustable input parameters, load, and damping conceptually influence expected behavior.',
    },
    designWeaknesses: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Potential bottlenecks, thermal/mechanical/latency failure risks, or instability zones under stress.',
    },
    suggestedImprovements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Engineering changes or control strategies to investigate in physical or solver tests.',
    },
    parameterGuidance: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          parameter: { type: Type.STRING },
          observation: { type: Type.STRING },
          suggestedAdjustment: { type: Type.STRING },
        },
        required: ['parameter', 'observation', 'suggestedAdjustment'],
      },
    },
    limitationsNote: {
      type: Type.STRING,
      description: 'Explicit statement explaining why these conceptual estimates cannot replace FEA/CFD/SPICE or physical bench validation.',
    },
  },
  required: [
    'outcomeExplanation',
    'designWeaknesses',
    'suggestedImprovements',
    'parameterGuidance',
    'limitationsNote',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
    res.json({
      configured,
      model: MODEL_NAME,
      message: configured
        ? 'Server-side Gemini integration is configured.'
        : 'GEMINI_API_KEY is not set on the server. Configure it in Settings > Secrets.',
    });
  });

  app.post('/api/ideas/analyze', async (req: Request, res: Response) => {
    try {
      const { ideaText, domainHint } = (req.body ?? {}) as {
        ideaText?: unknown;
        domainHint?: unknown;
      };

      if (typeof ideaText !== 'string' || ideaText.trim().length < 10) {
        res.status(400).json({
          error: 'Please enter an invention idea with at least 10 characters before analyzing.',
        });
        return;
      }

      if (ideaText.trim().length > 8000) {
        res.status(400).json({
          error: 'Idea description exceeds the 8,000-character limit. Please shorten your input.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const cleanDomain =
        typeof domainHint === 'string' && domainHint.trim()
          ? domainHint.trim()
          : 'Auto-detect from idea';

      const systemInstruction = [
        'You are the Idea Intelligence Engine inside PROJECT INVENTION OS.',
        'Analyze the user-submitted invention idea with clear, practical engineering rigor.',
        'CRITICAL INTEGRITY RULES:',
        '1. Never invent, cite, or fabricate academic papers, DOI numbers, patent filing numbers, clinical trials, or experimental test metrics.',
        '2. Frame feasibility assessments, resource estimates, and solutions strictly as preliminary unverified hypotheses that the engineer must validate.',
        '3. Keep language concise, technical, and free of hype.',
      ].join('\n');

      const prompt = [
        `Domain Context: ${cleanDomain}`,
        'Analyze the following invention concept and populate every structured section:',
        '--- BEGIN USER INVENTION IDEA ---',
        ideaText.trim(),
        '--- END USER INVENTION IDEA ---',
      ].join('\n\n');

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI model returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        analysis: parsed,
        model: MODEL_NAME,
        analyzedAt: new Date().toISOString(),
        unverifiedNotice:
          'AI-generated suggestions are unverified preliminary hypotheses and contain no experimental proof or prior-art clearance.',
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to analyze the invention idea right now.');
    }
  });

  app.post('/api/novelty/analyze', async (req: Request, res: Response) => {
    try {
      const {
        inventionId,
        title,
        domain,
        summary,
        problemStatement,
        coreMechanism,
        searchQuery,
        workspaceSampleRefs,
      } = (req.body ?? {}) as {
        inventionId?: unknown;
        title?: unknown;
        domain?: unknown;
        summary?: unknown;
        problemStatement?: unknown;
        coreMechanism?: unknown;
        searchQuery?: unknown;
        workspaceSampleRefs?: unknown;
      };

      if (typeof title !== 'string' || !title.trim() || typeof problemStatement !== 'string' || !problemStatement.trim()) {
        res.status(400).json({
          error: 'Selected invention must include a valid title and problem statement.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const effectiveQuery =
        typeof searchQuery === 'string' && searchQuery.trim()
          ? searchQuery.trim()
          : `${title.trim()} ${typeof domain === 'string' ? domain.trim() : ''} existing technology prior approaches`;

      // Step 1: Attempt live Google Search grounding to retrieve real verifiable web sources
      interface GroundedWebSource {
        title: string;
        uri: string;
      }
      const verifiedWebSources: GroundedWebSource[] = [];
      let searchSummaryText = '';

      try {
        const searchResponse = await generateWithRetry(ai, {
          model: MODEL_NAME,
          contents: [
            `Find real existing technologies, published engineering solutions, or public technical references related to:`,
            `Query: ${effectiveQuery}`,
            `Invention Title: ${title.trim()}`,
            `Core Mechanism: ${typeof coreMechanism === 'string' ? coreMechanism.trim() : ''}`,
            `Summarize only factual existing approaches returned by web search. Do not invent patent numbers or URLs.`,
          ].join('\n'),
          config: {
            tools: [{ googleSearch: {} }],
          },
        });

        searchSummaryText = (searchResponse.text ?? '').trim();
        const chunks =
          searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          const seenUris = new Set<string>();
          for (const chunk of chunks) {
            const web = (chunk as { web?: { uri?: string; title?: string } })?.web;
            if (web?.uri && /^https?:\/\//i.test(web.uri) && !seenUris.has(web.uri)) {
              seenUris.add(web.uri);
              verifiedWebSources.push({
                title: web.title?.trim() || web.uri,
                uri: web.uri,
              });
            }
          }
        }
      } catch {
        // If search grounding is unavailable in the environment, proceed transparently without fabricated sources
      }

      const sampleRefsList = Array.isArray(workspaceSampleRefs)
        ? workspaceSampleRefs.slice(0, 6)
        : [];

      const hasVerifiedWeb = verifiedWebSources.length > 0;
      const groundingStatus = hasVerifiedWeb
        ? 'verified_web_sources'
        : sampleRefsList.length > 0
        ? 'workspace_sample_only'
        : 'limited_evidence';

      // Step 2: Structured comparison synthesis strictly grounded in provided sources
      const systemInstruction = [
        'You are the Novelty & Innovation Analyzer inside PROJECT INVENTION OS.',
        'STRICT ACCURACY & LEGAL INTEGRITY RULES:',
        '1. NEVER claim an invention is legally novel, non-obvious, or patentable.',
        '2. NEVER invent patent numbers (e.g. US10XXXXXX), DOIs, academic citations, publication dates, or URLs.',
        '3. In similarTechnologies, ONLY assign a sourceUrl if it matches one of the exact VERIFIED WEB SOURCES provided below. If no verified web URL applies, set sourceUrl to "" and mark it clearly as derived from workspace sample notes or general engineering baseline.',
        '4. Treat all similarity percentages strictly as approximate conceptual overlap estimates, never legal conclusions.',
        '5. If reliable external evidence is scarce or unavailable, state that explicitly in evidenceNote.',
      ].join('\n');

      const analysisPrompt = [
        `INVENTION TO ANALYZE:`,
        `- Title: ${title.trim()}`,
        `- Domain: ${typeof domain === 'string' ? domain : 'General'}`,
        `- Summary: ${typeof summary === 'string' ? summary : ''}`,
        `- Problem: ${problemStatement.trim()}`,
        `- Core Mechanism: ${typeof coreMechanism === 'string' ? coreMechanism : ''}`,
        ``,
        `VERIFIED WEB SOURCES FROM SEARCH (${verifiedWebSources.length} found):`,
        verifiedWebSources.length > 0
          ? verifiedWebSources
              .map((s, i) => `${i + 1}. "${s.title}" — ${s.uri}`)
              .join('\n')
          : 'None returned from web search.',
        ``,
        `SEARCH GROUNDING CONTEXT:`,
        searchSummaryText || 'No live web summary returned.',
        ``,
        `WORKSPACE SAMPLE REFERENCES (${sampleRefsList.length}):`,
        JSON.stringify(sampleRefsList),
        ``,
        `Produce a thorough, honest comparison across: similarTechnologies, commonFeatures, distinctiveFeatures, dimensionComparison (4 dimensions: Mechanism Architecture, Material / Tech Stack, Operating Environment, Integration & Maintenance), innovationGaps, and improvementOptions.`,
      ].join('\n');

      const structuredResp = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: analysisPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: noveltyAnalysisSchema,
        },
      });

      const rawJson = (structuredResp.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'The AI model returned an empty novelty analysis. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
      const allowedUrls = new Set(verifiedWebSources.map((s) => s.uri));

      const normalizedSimilar = Array.isArray(parsed.similarTechnologies)
        ? parsed.similarTechnologies.map(
            (
              item: {
                title?: string;
                description?: string;
                sourceUrl?: string;
                publishedDate?: string;
                approximateSimilarityPercent?: number;
                similarities?: string[];
                differences?: string[];
              },
              idx: number
            ) => {
              const candidateUrl = (item.sourceUrl || '').trim();
              const isVerified = Boolean(candidateUrl && allowedUrls.has(candidateUrl));
              return {
                id: `sim-tech-${Date.now()}-${idx}`,
                title: item.title || 'Existing Baseline Approach',
                description: item.description || '',
                sourceType: isVerified
                  ? 'Verified Web Source'
                  : 'Workspace Sample Data',
                sourceUrl: isVerified ? candidateUrl : undefined,
                publishedDate: item.publishedDate || 'Date not specified',
                approximateSimilarityPercent: Math.max(
                  0,
                  Math.min(100, Number(item.approximateSimilarityPercent) || 0)
                ),
                similarities: Array.isArray(item.similarities) ? item.similarities : [],
                differences: Array.isArray(item.differences) ? item.differences : [],
              };
            }
          )
        : [];

      // Also ensure any verified web sources not directly referenced by the LLM are still surfaced cleanly if needed
      res.json({
        report: {
          inventionId: typeof inventionId === 'string' ? inventionId : '',
          searchQueryUsed: effectiveQuery,
          analyzedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
          groundingStatus,
          evidenceNote:
            parsed.evidenceNote ||
            (hasVerifiedWeb
              ? `Retrieved ${verifiedWebSources.length} grounded web reference(s). Similarity figures are approximate conceptual comparisons.`
              : 'No external web search sources were verified for this query; comparison relies on workspace sample records and preliminary AI engineering synthesis.'),
          approximateOverallOverlapPercent: Math.max(
            0,
            Math.min(100, Number(parsed.approximateOverallOverlapPercent) || 0)
          ),
          similarTechnologies: normalizedSimilar,
          commonFeatures: Array.isArray(parsed.commonFeatures) ? parsed.commonFeatures : [],
          distinctiveFeatures: Array.isArray(parsed.distinctiveFeatures)
            ? parsed.distinctiveFeatures
            : [],
          dimensionComparison: Array.isArray(parsed.dimensionComparison)
            ? parsed.dimensionComparison
            : [],
          innovationGaps: Array.isArray(parsed.innovationGaps)
            ? parsed.innovationGaps
            : [],
          improvementOptions: Array.isArray(parsed.improvementOptions)
            ? parsed.improvementOptions
            : [],
          legalDisclaimer:
            'Approximate technical comparison only. This output does not constitute a legal patentability, novelty, or freedom-to-operate opinion.',
        },
        verifiedWebSources,
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to complete novelty analysis right now.');
    }
  });

  app.post('/api/design/assist', async (req: Request, res: Response) => {
    try {
      const {
        title,
        domain,
        problemStatement,
        designDescription,
        components,
        architectureBlocks,
      } = (req.body ?? {}) as {
        title?: unknown;
        domain?: unknown;
        problemStatement?: unknown;
        designDescription?: unknown;
        components?: unknown;
        architectureBlocks?: unknown;
      };

      if (typeof title !== 'string' || !title.trim()) {
        res.status(400).json({
          error: 'Selected invention must include a valid project title.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const systemInstruction = [
        'You are the Design Assistant inside PROJECT INVENTION OS.',
        'Provide practical, critical engineering feedback to refine the user’s conceptual invention design.',
        'STRICT ACCURACY RULES:',
        '1. NEVER invent real-world lab test results, certified material fatigue numbers, regulatory approvals, or verified experimental specifications.',
        '2. Clearly frame all material suggestions, advantages, limitations, and challenges as unverified engineering suggestions requiring empirical validation.',
        '3. Keep recommendations concise, actionable, and grounded in the submitted components and architecture.',
      ].join('\n');

      const prompt = [
        `PROJECT: ${title.trim()} (${typeof domain === 'string' ? domain : 'Engineering'})`,
        `PROBLEM STATEMENT: ${typeof problemStatement === 'string' ? problemStatement : ''}`,
        `DESIGN DESCRIPTION: ${typeof designDescription === 'string' ? designDescription : ''}`,
        `REGISTERED COMPONENTS: ${JSON.stringify(Array.isArray(components) ? components.slice(0, 12) : [])}`,
        `ARCHITECTURE BLOCKS: ${JSON.stringify(Array.isArray(architectureBlocks) ? architectureBlocks.slice(0, 12) : [])}`,
        `Evaluate this conceptual design and return structured suggestions for improvements, advantages, limitations, materials, technical challenges, and unverified assumptions.`,
      ].join('\n\n');

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: designAssistantSchema,
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'The AI model returned an empty design suggestion. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
      const allowedKinds = ['Input', 'Processing', 'Output', 'Storage', 'Control'] as const;
      const normalizedComponents = Array.isArray(parsed.suggestedComponents)
        ? parsed.suggestedComponents.map((c: Record<string, unknown>) => ({
            name: String(c.name || 'Candidate Subsystem'),
            purpose: String(c.purpose || ''),
            materialOrStack: String(c.materialOrStack || 'Specification pending'),
            estimatedCostUsd: Math.max(0, Number(c.estimatedCostUsd) || 0),
            technicalRequirements: String(c.technicalRequirements || ''),
          }))
        : [];
      const normalizedArch = Array.isArray(parsed.architectureSuggestions)
        ? parsed.architectureSuggestions.map((a: Record<string, unknown>) => {
            const kindCandidate = String(a.blockKind || 'Processing');
            const safeKind = (allowedKinds as readonly string[]).includes(kindCandidate)
              ? kindCandidate
              : 'Processing';
            return {
              blockLabel: String(a.blockLabel || 'Suggested Stage'),
              blockKind: safeKind,
              rationale: String(a.rationale || ''),
            };
          })
        : [];

      res.json({
        suggestion: {
          generatedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
          isUnverifiedAiSuggestion: true,
          summary: parsed.summary || '',
          advantages: Array.isArray(parsed.advantages) ? parsed.advantages : [],
          limitations: Array.isArray(parsed.limitations) ? parsed.limitations : [],
          recommendedMaterials: Array.isArray(parsed.recommendedMaterials)
            ? parsed.recommendedMaterials
            : [],
          suggestedComponents: normalizedComponents,
          architectureSuggestions: normalizedArch,
          technicalChallenges: Array.isArray(parsed.technicalChallenges)
            ? parsed.technicalChallenges
            : [],
          designAssumptions: Array.isArray(parsed.designAssumptions)
            ? parsed.designAssumptions
            : [],
        },
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to generate design suggestions right now.');
    }
  });

  app.post('/api/simulation/assist', async (req: Request, res: Response) => {
    try {
      const {
        title,
        domain,
        problemStatement,
        coreMechanism,
        components,
        activeParameters,
        scenarios,
      } = (req.body ?? {}) as {
        title?: unknown;
        domain?: unknown;
        problemStatement?: unknown;
        coreMechanism?: unknown;
        components?: unknown;
        activeParameters?: unknown;
        scenarios?: unknown;
      };

      if (typeof title !== 'string' || !title.trim()) {
        res.status(400).json({
          error: 'Selected invention must include a valid project title.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const systemInstruction = [
        'You are the Simulation Assistant inside PROJECT INVENTION OS.',
        'Analyze the user’s conceptual simulation parameters and hypothetical scenarios.',
        'STRICT ACCURACY RULES:',
        '1. NEVER present hypothetical or AI-generated outputs as verified physical test results or certified simulation solver data.',
        '2. Frame all outcome explanations, weakness flags, and parameter guidance strictly as qualitative conceptual estimates requiring real FEA, SPICE, CFD, or bench validation.',
        '3. Never fabricate laboratory test numbers, ASTM/ISO test certifications, or experimental measurements.',
      ].join('\n');

      const prompt = [
        `PROJECT: ${title.trim()} (${typeof domain === 'string' ? domain : 'Engineering'})`,
        `PROBLEM STATEMENT: ${typeof problemStatement === 'string' ? problemStatement : ''}`,
        `WORKING PRINCIPLE: ${typeof coreMechanism === 'string' ? coreMechanism : ''}`,
        `COMPONENTS: ${JSON.stringify(Array.isArray(components) ? components.slice(0, 12) : [])}`,
        `CURRENT SIMULATION CONTROLS: ${JSON.stringify(activeParameters ?? {})}`,
        `HYPOTHETICAL SCENARIOS COMPARED: ${JSON.stringify(Array.isArray(scenarios) ? scenarios.slice(0, 8) : [])}`,
        `Explain possible conceptual outcomes, potential design weaknesses, suggested improvements, parameter adjustments, and key modeling limitations.`,
      ].join('\n\n');

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: simulationAssistantSchema,
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'The AI model returned an empty simulation analysis. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({
        analysis: {
          generatedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
          isUnverifiedAiEstimate: true,
          outcomeExplanation: parsed.outcomeExplanation || '',
          designWeaknesses: Array.isArray(parsed.designWeaknesses)
            ? parsed.designWeaknesses
            : [],
          suggestedImprovements: Array.isArray(parsed.suggestedImprovements)
            ? parsed.suggestedImprovements
            : [],
          parameterGuidance: Array.isArray(parsed.parameterGuidance)
            ? parsed.parameterGuidance
            : [],
          limitationsNote:
            parsed.limitationsNote ||
            'AI-generated conceptual estimate only; not verified by physical testing or external numerical solvers.',
        },
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to generate simulation insights right now.');
    }
  });

  // 5. Research Explorer Grounded Search
  app.post('/api/research/search', async (req: Request, res: Response) => {
    try {
      const { query, discipline } = (req.body ?? {}) as {
        query?: unknown;
        discipline?: unknown;
      };

      if (typeof query !== 'string' || query.trim().length < 3) {
        res.status(400).json({
          error: 'Please enter a scientific or engineering search query (at least 3 characters).',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const cleanDiscipline =
        typeof discipline === 'string' && discipline.trim()
          ? discipline.trim()
          : 'All Disciplines';

      interface GroundedSource {
        title: string;
        uri: string;
      }
      const verifiedWebSources: GroundedSource[] = [];
      let searchSummaryText = '';

      try {
        const searchResponse = await generateWithRetry(ai, {
          model: MODEL_NAME,
          contents: [
            `Explore real scientific principles, technologies, and public engineering literature for:`,
            `Topic Query: ${query.trim()}`,
            `Discipline Focus: ${cleanDiscipline}`,
            `CRITICAL INTEGRITY RULES:`,
            `- Rely strictly on verified web search results.`,
            `- Do NOT invent author names, DOI numbers, patent IDs, publication dates, or journal citations.`,
            `- Clearly explain the core scientific principles, engineering trade-offs, and open challenges.`,
          ].join('\n'),
          config: {
            tools: [{ googleSearch: {} }],
          },
        });

        searchSummaryText = (searchResponse.text ?? '').trim();
        const chunks =
          searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          const seen = new Set<string>();
          for (const chunk of chunks) {
            const web = (chunk as { web?: { uri?: string; title?: string } })?.web;
            if (web?.uri && /^https?:\/\//i.test(web.uri) && !seen.has(web.uri)) {
              seen.add(web.uri);
              verifiedWebSources.push({
                title: web.title?.trim() || web.uri,
                uri: web.uri,
              });
            }
          }
        }
      } catch {
        // Proceed gracefully if search grounding fails temporarily
      }

      const synthesisSchema = {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedFollowUps: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['summary', 'keyConcepts', 'suggestedFollowUps'],
      };

      const synthResp = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: [
          `Query: ${query.trim()} (Discipline: ${cleanDiscipline})`,
          `Grounded Search Output:\n${searchSummaryText || 'No live web output retrieved.'}`,
          `Verified URLs count: ${verifiedWebSources.length}`,
          `Synthesize a concise, factual overview, 4–6 key scientific/technical concepts, and 3 useful follow-up exploration queries. Never invent DOIs, authors, dates, or citations.`,
        ].join('\n\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: synthesisSchema,
        },
      });

      const parsed = JSON.parse((synthResp.text ?? '{}').trim() || '{}');
      res.json({
        result: {
          query: query.trim(),
          discipline: cleanDiscipline,
          summary:
            parsed.summary ||
            searchSummaryText ||
            'No reliable web synthesis was returned for this query.',
          keyConcepts: Array.isArray(parsed.keyConcepts) ? parsed.keyConcepts : [],
          suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
            ? parsed.suggestedFollowUps
            : [],
          verifiedWebSources,
          groundingStatus:
            verifiedWebSources.length > 0
              ? 'verified_web_sources'
              : 'limited_evidence',
          searchedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
        },
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to execute research search right now.');
    }
  });

  // 5B. AI Research Assistant (Explain user-supplied research text/notes)
  app.post('/api/research/explain', async (req: Request, res: Response) => {
    try {
      const { researchText, sourceTitle, sourceType, focusQuestion, targetInvention } =
        (req.body ?? {}) as {
          researchText?: unknown;
          sourceTitle?: unknown;
          sourceType?: unknown;
          focusQuestion?: unknown;
          targetInvention?: unknown;
        };

      if (typeof researchText !== 'string' || researchText.trim().length < 20) {
        res.status(400).json({
          error: 'Please paste or supply at least 20 characters of research text, abstract, standard, or notes to explain.',
        });
        return;
      }

      if (researchText.trim().length > 12000) {
        res.status(400).json({
          error: 'Supplied research text exceeds the 12,000-character limit. Please trim to a focused excerpt.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const explainSchema = {
        type: Type.OBJECT,
        properties: {
          sourceTitle: {
            type: Type.STRING,
            description: 'Concise title describing the user-supplied research text.',
          },
          plainLanguageSummary: {
            type: Type.STRING,
            description: 'Clear, accessible explanation of what the supplied research text states.',
          },
          keyFindingsAndPrinciples: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Core mechanisms, quantitative relationships, or claims explicitly present in the supplied text.',
          },
          engineeringImplications: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Practical ways these findings could guide engineering design or subsystem choices (labeled as unverified guidance).',
          },
          limitationsAndGaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Missing experimental conditions, boundary constraints, or assumptions not answered by the excerpt.',
          },
          suggestedNextQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3-4 specific follow-up verification or literature check questions.',
          },
          evidenceGroundingNote: {
            type: Type.STRING,
            description: 'Explicit note clarifying this analysis explains only the user-supplied excerpt without external lab verification.',
          },
        },
        required: [
          'sourceTitle',
          'plainLanguageSummary',
          'keyFindingsAndPrinciples',
          'engineeringImplications',
          'limitationsAndGaps',
          'suggestedNextQuestions',
          'evidenceGroundingNote',
        ],
      };

      const systemInstruction = [
        'You are the AI Research Assistant inside PROJECT INVENTION OS.',
        'Your job is to explain, structure, and translate research material supplied directly by the user.',
        'CRITICAL INTEGRITY RULES:',
        '1. Base factual claims about the source ONLY on the text provided by the user.',
        '2. NEVER invent citations, DOIs, authors, journal names, patent IDs, or experimental results that are not in the user text.',
        '3. If the supplied excerpt omits operating conditions, sample sizes, or failure boundaries, point that out in limitationsAndGaps.',
        '4. Clearly frame engineeringImplications as unverified AI synthesis for further investigation.',
      ].join('\n');

      const promptParts = [
        `SOURCE TITLE (optional): ${typeof sourceTitle === 'string' && sourceTitle.trim() ? sourceTitle.trim() : 'Infer from excerpt'}`,
        `SOURCE TYPE: ${typeof sourceType === 'string' && sourceType.trim() ? sourceType.trim() : 'User-supplied technical document / excerpt'}`,
        typeof focusQuestion === 'string' && focusQuestion.trim()
          ? `USER FOCUS QUESTION: ${focusQuestion.trim()}`
          : '',
        targetInvention
          ? `TARGET INVENTION CONTEXT: ${JSON.stringify(targetInvention)}`
          : '',
        '--- BEGIN USER-SUPPLIED RESEARCH ---',
        researchText.trim(),
        '--- END USER-SUPPLIED RESEARCH ---',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: promptParts,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: explainSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI model returned an empty research explanation. Please retry.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      const preview = researchText.trim().slice(0, 220);

      res.json({
        explanation: {
          id: `resexp-${Date.now()}`,
          sourceTitle:
            (typeof sourceTitle === 'string' && sourceTitle.trim()) ||
            parsed.sourceTitle ||
            'User-Supplied Research Note',
          sourceExcerptPreview:
            researchText.trim().length > 220 ? `${preview}...` : preview,
          focusQuestion:
            typeof focusQuestion === 'string' && focusQuestion.trim()
              ? focusQuestion.trim()
              : undefined,
          plainLanguageSummary: parsed.plainLanguageSummary || '',
          keyFindingsAndPrinciples: Array.isArray(parsed.keyFindingsAndPrinciples)
            ? parsed.keyFindingsAndPrinciples
            : [],
          engineeringImplications: Array.isArray(parsed.engineeringImplications)
            ? parsed.engineeringImplications
            : [],
          limitationsAndGaps: Array.isArray(parsed.limitationsAndGaps)
            ? parsed.limitationsAndGaps
            : [],
          suggestedNextQuestions: Array.isArray(parsed.suggestedNextQuestions)
            ? parsed.suggestedNextQuestions
            : [],
          evidenceGroundingNote:
            parsed.evidenceGroundingNote ||
            'Structured explanation generated strictly from user-supplied research text. Engineering implications are unverified suggestions.',
          explainedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
          isUnverifiedAiSynthesis: true,
        },
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to explain the supplied research right now.');
    }
  });

  // 6. Project Genesis (12-Section Invention Generator + Refinement)
  app.post('/api/genesis/generate', async (req: Request, res: Response) => {
    try {
      const { problemInput, domainHint, refinementInstruction, previousConcept } =
        (req.body ?? {}) as {
          problemInput?: unknown;
          domainHint?: unknown;
          refinementInstruction?: unknown;
          previousConcept?: unknown;
        };

      if (typeof problemInput !== 'string' || problemInput.trim().length < 12) {
        res.status(400).json({
          error: 'Please describe a human or engineering challenge (at least 12 characters).',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const genesisSchema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          domain: { type: Type.STRING },
          architectureKind: {
            type: Type.STRING,
            description:
              'Must be one of: Thermal-Energy, Bio-Sensor, Autonomous-System, Materials-Grid',
          },
          problemAddressed: { type: Type.STRING },
          scientificPrinciple: { type: Type.STRING },
          coreMechanism: { type: Type.STRING },
          targetUsers: { type: Type.ARRAY, items: { type: Type.STRING } },
          systemArchitecture: { type: Type.STRING },
          keySubsystems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                role: { type: Type.STRING },
                materialOrStack: { type: Type.STRING },
                estimatedCostUsd: { type: Type.INTEGER },
              },
              required: ['name', 'role', 'materialOrStack', 'estimatedCostUsd'],
            },
          },
          materialsAndStack: { type: Type.ARRAY, items: { type: Type.STRING } },
          conceptualWorkflow: { type: Type.ARRAY, items: { type: Type.STRING } },
          potentialApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
          technicalChallenges: { type: Type.ARRAY, items: { type: Type.STRING } },
          ethicalAndSafetyNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
          firstPrototypeStep: { type: Type.STRING },
        },
        required: [
          'title',
          'domain',
          'architectureKind',
          'problemAddressed',
          'scientificPrinciple',
          'coreMechanism',
          'targetUsers',
          'systemArchitecture',
          'keySubsystems',
          'materialsAndStack',
          'conceptualWorkflow',
          'potentialApplications',
          'technicalChallenges',
          'ethicalAndSafetyNotes',
          'firstPrototypeStep',
        ],
      };

      const systemInstruction = [
        'You are PROJECT GENESIS inside PROJECT INVENTION OS.',
        'Generate a structured, high-rigor conceptual invention architecture to address a major human or industrial challenge.',
        'INTEGRITY RULES:',
        '1. Clearly frame all mechanisms, material costs, and performance expectations as unverified AI-generated concepts requiring laboratory validation and prior-art search.',
        '2. Never invent academic citations, DOIs, clinical approvals, or patent clearance claims.',
        '3. Keep keySubsystems to 3–5 concrete functional modules with realistic ballpark prototype sample costs in USD.',
      ].join('\n');

      const promptParts = [
        `CHALLENGE / PROBLEM INPUT: ${problemInput.trim()}`,
        `PREFERRED DOMAIN: ${typeof domainHint === 'string' && domainHint.trim() ? domainHint.trim() : 'Auto-detect'}`,
      ];

      if (
        typeof refinementInstruction === 'string' &&
        refinementInstruction.trim() &&
        previousConcept
      ) {
        promptParts.push(
          `PREVIOUS CONCEPT JSON: ${JSON.stringify(previousConcept)}`,
          `REFINEMENT REQUEST: ${refinementInstruction.trim()}`
        );
      }

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: promptParts.join('\n\n'),
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: genesisSchema,
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim() || '{}');
      const allowedKinds = [
        'Thermal-Energy',
        'Bio-Sensor',
        'Autonomous-System',
        'Materials-Grid',
      ] as const;
      const archKind = allowedKinds.includes(parsed.architectureKind)
        ? parsed.architectureKind
        : 'Materials-Grid';

      res.json({
        concept: {
          id: `gen-${Date.now()}`,
          problemInput: problemInput.trim(),
          title: parsed.title || 'Conceptual Invention System',
          domain: parsed.domain || 'Applied Engineering',
          architectureKind: archKind,
          problemAddressed: parsed.problemAddressed || problemInput.trim(),
          scientificPrinciple: parsed.scientificPrinciple || '',
          coreMechanism: parsed.coreMechanism || '',
          targetUsers: Array.isArray(parsed.targetUsers) ? parsed.targetUsers : [],
          systemArchitecture: parsed.systemArchitecture || '',
          keySubsystems: Array.isArray(parsed.keySubsystems) ? parsed.keySubsystems : [],
          materialsAndStack: Array.isArray(parsed.materialsAndStack)
            ? parsed.materialsAndStack
            : [],
          conceptualWorkflow: Array.isArray(parsed.conceptualWorkflow)
            ? parsed.conceptualWorkflow
            : [],
          potentialApplications: Array.isArray(parsed.potentialApplications)
            ? parsed.potentialApplications
            : [],
          technicalChallenges: Array.isArray(parsed.technicalChallenges)
            ? parsed.technicalChallenges
            : [],
          ethicalAndSafetyNotes: Array.isArray(parsed.ethicalAndSafetyNotes)
            ? parsed.ethicalAndSafetyNotes
            : [],
          firstPrototypeStep: parsed.firstPrototypeStep || '',
          noveltyDisclaimer:
            'Unverified AI-generated concept. Not guaranteed to be legally novel, patentable, or physically proven; verify prior art and run empirical testing.',
          generatedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
        },
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to generate Project Genesis concept right now.');
    }
  });

  // 7. Invention Evolution Engine (V1-V5 Roadmap + What-If Scenarios)
  app.post('/api/evolution/suggest', async (req: Request, res: Response) => {
    try {
      const { title, domain, problemStatement, coreMechanism, subsystems, whatIfPrompt } =
        (req.body ?? {}) as {
          title?: unknown;
          domain?: unknown;
          problemStatement?: unknown;
          coreMechanism?: unknown;
          subsystems?: unknown;
          whatIfPrompt?: unknown;
        };

      if (typeof title !== 'string' || !title.trim()) {
        res.status(400).json({ error: 'Invention title is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (typeof whatIfPrompt === 'string' && whatIfPrompt.trim()) {
        const whatIfSchema = {
          type: Type.OBJECT,
          properties: {
            outcomeSummary: { type: Type.STRING },
            benefits: { type: Type.ARRAY, items: { type: Type.STRING } },
            tradeoffs: { type: Type.ARRAY, items: { type: Type.STRING } },
            costImpactNote: { type: Type.STRING },
            efficiencyImpactNote: { type: Type.STRING },
          },
          required: [
            'outcomeSummary',
            'benefits',
            'tradeoffs',
            'costImpactNote',
            'efficiencyImpactNote',
          ],
        };

        const resp = await generateWithRetry(ai, {
          model: MODEL_NAME,
          contents: [
            `PROJECT: ${title.trim()} (${typeof domain === 'string' ? domain : 'Engineering'})`,
            `MECHANISM: ${typeof coreMechanism === 'string' ? coreMechanism : ''}`,
            `SUBSYSTEMS: ${JSON.stringify(Array.isArray(subsystems) ? subsystems.slice(0, 8) : [])}`,
            `WHAT-IF SCENARIO: ${whatIfPrompt.trim()}`,
            `Analyze this hypothetical architectural change. Clearly treat all cost/efficiency notes as conceptual estimates, never verified experimental benchmarks.`,
          ].join('\n\n'),
          config: {
            responseMimeType: 'application/json',
            responseSchema: whatIfSchema,
          },
        });

        const parsed = JSON.parse((resp.text ?? '{}').trim() || '{}');
        res.json({
          whatIf: {
            id: `whatif-${Date.now()}`,
            prompt: whatIfPrompt.trim(),
            outcomeSummary: parsed.outcomeSummary || '',
            benefits: Array.isArray(parsed.benefits) ? parsed.benefits : [],
            tradeoffs: Array.isArray(parsed.tradeoffs) ? parsed.tradeoffs : [],
            costImpactNote: parsed.costImpactNote || 'Hypothetical cost impact requires vendor quotes.',
            efficiencyImpactNote:
              parsed.efficiencyImpactNote || 'Hypothetical efficiency impact requires bench validation.',
            createdAt: new Date().toISOString(),
            isHypothetical: true,
          },
        });
        return;
      }

      const roadmapSchema = {
        type: Type.OBJECT,
        properties: {
          overviewNote: { type: Type.STRING },
          versions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                versionTag: { type: Type.STRING },
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                keyUpgrade: { type: Type.STRING },
                alternativeTechnology: { type: Type.STRING },
                hypotheticalCostIndex: { type: Type.INTEGER },
                hypotheticalEfficiencyIndex: { type: Type.INTEGER },
              },
              required: [
                'versionTag',
                'title',
                'summary',
                'keyUpgrade',
                'alternativeTechnology',
                'hypotheticalCostIndex',
                'hypotheticalEfficiencyIndex',
              ],
            },
          },
        },
        required: ['overviewNote', 'versions'],
      };

      const resp = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: [
          `PROJECT: ${title.trim()} (${typeof domain === 'string' ? domain : 'Engineering'})`,
          `PROBLEM: ${typeof problemStatement === 'string' ? problemStatement : ''}`,
          `MECHANISM: ${typeof coreMechanism === 'string' ? coreMechanism : ''}`,
          `SUBSYSTEMS: ${JSON.stringify(Array.isArray(subsystems) ? subsystems.slice(0, 8) : [])}`,
          `Generate a 5-generation conceptual evolution horizon (strictly tagged V1, V2, V3, V4, V5) exploring progressive architectural upgrades, alternative technologies, and relative 0–100 hypothetical cost & efficiency indices. Label strictly as hypothetical future concepts, never proven specs.`,
        ].join('\n\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: roadmapSchema,
        },
      });

      const parsed = JSON.parse((resp.text ?? '{}').trim() || '{}');
      const tags: Array<'V1' | 'V2' | 'V3' | 'V4' | 'V5'> = ['V1', 'V2', 'V3', 'V4', 'V5'];
      const versions = (Array.isArray(parsed.versions) ? parsed.versions : [])
        .slice(0, 5)
        .map((v: Record<string, unknown>, idx: number) => ({
          versionTag: tags[idx] || 'V1',
          title: String(v.title || `Generation ${tags[idx]}`),
          summary: String(v.summary || ''),
          keyUpgrade: String(v.keyUpgrade || ''),
          alternativeTechnology: String(v.alternativeTechnology || ''),
          hypotheticalCostIndex: Math.max(10, Math.min(100, Number(v.hypotheticalCostIndex) || 50)),
          hypotheticalEfficiencyIndex: Math.max(
            10,
            Math.min(100, Number(v.hypotheticalEfficiencyIndex) || 50)
          ),
          isHypothetical: true as const,
        }));

      res.json({
        roadmap: {
          generatedAt: new Date().toISOString(),
          modelUsed: MODEL_NAME,
          isHypotheticalConcept: true,
          overviewNote:
            parsed.overviewNote ||
            'Hypothetical multi-generation evolution trajectory; all future versions require physical validation.',
          versions,
        },
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to generate evolution insights right now.');
    }
  });

  // 8. Global AI Assistant
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, activeModule, selectedInvention } = (req.body ?? {}) as {
        message?: unknown;
        history?: unknown;
        activeModule?: unknown;
        selectedInvention?: unknown;
      };

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const systemInstruction = [
        'You are the integrated R&D Copilot inside PROJECT INVENTION OS.',
        'Help the user brainstorm, structure engineering requirements, inspect risks, prepare prototype plans, and navigate workspace modules.',
        'RULES:',
        '1. Never fabricate citations, DOIs, patent filings, or physical lab results.',
        '2. Clearly note when technical advice is an unverified suggestion requiring physical validation.',
        '3. Keep responses concise, structured, and directly helpful for the active workspace module.',
      ].join('\n');

      const contextLines = [
        `Active Module: ${typeof activeModule === 'string' ? activeModule : 'Dashboard'}`,
        selectedInvention
          ? `Selected Invention Context: ${JSON.stringify(selectedInvention)}`
          : 'No specific invention selected.',
      ];

      const priorHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) =>
              `${h.role === 'assistant' ? 'Assistant' : 'User'}: ${String(h.text || '')}`
            )
            .join('\n')
        : '';

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: [
          contextLines.join('\n'),
          priorHistory ? `Recent Conversation:\n${priorHistory}` : '',
          `User Question: ${message.trim()}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        config: {
          systemInstruction,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Assistant returned an empty response.' });
        return;
      }

      res.json({
        reply,
        model: MODEL_NAME,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      handleGeminiError(res, err, 'Unable to reach AI Assistant right now.');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PROJECT INVENTION OS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
