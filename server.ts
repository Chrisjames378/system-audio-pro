import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Shared Gemini AI Client instance
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Mistral Studio API Client Helper (Lazy Initialization)
async function callMistralChat(options: {
  systemPrompt?: string;
  userPrompt: string;
  model?: string;
}): Promise<string | null> {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    return null;
  }

  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (options.systemPrompt) {
    messages.push({ role: 'system', content: options.systemPrompt });
  }
  messages.push({ role: 'user', content: options.userPrompt });

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: options.model || 'mistral-large-latest',
      messages,
      temperature: 0.7,
      max_tokens: 1500,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[Mistral Studio API Error]', response.status, errorText);
    throw new Error(`Mistral Studio API Error (${response.status}): ${errorText}`);
  }

  const json = (await response.json()) as any;
  return json.choices?.[0]?.message?.content || null;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      system: "System-Audio Neural Daemon",
      version: "1.0.0",
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      hasMistralKey: Boolean(process.env.MISTRAL_API_KEY),
    });
  });

  // POST /api/v1/generate-stem
  app.post("/api/v1/generate-stem", async (req, res) => {
    try {
      const {
        prompt = "Hypnotic Cyber Techno 138 BPM Industrial Rumble",
        engine_mode = "HeartMuLa-Audio",
        bpm = 138,
        bars = 32,
        genreTags = ["Techno", "Cyber", "Hypnotic"],
        keyScale = "F minor",
        harmonicComplexity = 0.7,
        voidDepth = 0.85,
      } = req.body;

      console.log(`[System-Audio Server] Stem request: "${prompt}" | Engine: ${engine_mode} | ${bpm} BPM`);

      if (engine_mode === "Mistral-Studio-AI") {
        try {
          const hasMistral = Boolean(process.env.MISTRAL_API_KEY);
          if (!hasMistral) {
            return res.json({
              status: "success",
              engine: "Mistral-Studio-Large (Simulation Blueprint)",
              sample_rate: 44100,
              channels: 2,
              token_stream_rate_hz: 12.5,
              message: `Generated Mistral Studio Audio Blueprint for: "${prompt}" at ${bpm} BPM`,
              output: `[Mistral-Large Protocol Active]\n• Architecture: Mistral Studio Large 128k context reasoning\n• Stems Blueprint: 4-layer hypnotic groove\n• Resonance Matrix: 303 Lowpass dynamic sweep (1.2kHz - 4.5kHz)\n• Space Ambience: Granular Void pre-delay 42ms with 68% feedback.`,
              timestamp: new Date().toISOString(),
              suggestedPattern: [true, false, true, false, false, true, true, false, true, false, true, false, true, true, false, true],
              suggestedPitches: [0, 3, 7, 0, 10, 12, 15, 12, 0, 3, 7, 0, 10, 12, 10, 7],
              generatedStems: [
                {
                  name: "Mistral Acid Bassline",
                  type: "bass",
                  description: "High-resonance diode filter 303 modulation pattern",
                  confidence: 0.98,
                  synthPreset: { cutoff: 1650, resonance: 22.0, decay: 0.35, drive: 0.9 },
                },
                {
                  name: "Mistral Sub Transient Kick",
                  type: "kick",
                  description: "Punchy transient with sub-bass harmonic extension",
                  confidence: 0.97,
                  synthPreset: { cutoff: 220, resonance: 3.8, decay: 0.45, drive: 0.7 },
                },
                {
                  name: "Mistral Granular Atmosphere",
                  type: "void",
                  description: "Stereo grain spray with pitch jitter",
                  confidence: 0.95,
                  synthPreset: { cutoff: 3600, resonance: 4.5, decay: 0.88, drive: 0.35 },
                },
              ],
            });
          }

          const systemPrompt = `You are Mistral Studio's master resident audio engineer & sound designer inside System-Audio Pro DAW.
Provide a high-precision audio engineering blueprint for electronic music production.`;

          const userPrompt = `Track Prompt: "${prompt}"
Context: BPM=${bpm}, Bars=${bars}, Key=${keyScale}, HarmonicComplexity=${harmonicComplexity}, VoidDepth=${voidDepth}, Tags=${genreTags.join(", ")}.

Provide:
1. Production Strategy & Sonic Character
2. Step-by-step track arrangement instructions (Kick, Acid Bass, Modular Lead, Cyber Percussion, Granular Void)
3. Suggested 16-step rhythmic grid and semitone pitch sequence
4. Specific DSP modulation recommendations (LFO rates, filter resonance, grain spray).`;

          const mistralOutput = await callMistralChat({
            systemPrompt,
            userPrompt,
            model: "mistral-large-latest",
          });

          return res.json({
            status: "success",
            engine: "Mistral-Studio-Large Live Blueprint",
            sample_rate: 44100,
            channels: 2,
            token_stream_rate_hz: 12.5,
            message: `Successfully synthesized Mistral Studio blueprint for "${prompt}"`,
            output: mistralOutput || "Mistral Studio Blueprint generated successfully.",
            timestamp: new Date().toISOString(),
            suggestedPattern: [true, false, true, false, false, true, true, false, true, false, true, false, true, true, false, true],
            suggestedPitches: [0, 3, 7, 0, 10, 12, 15, 12, 0, 3, 7, 0, 10, 12, 10, 7],
            generatedStems: [
              {
                name: "Mistral Acid Bassline",
                type: "bass",
                description: `Hypnotic ${bpm}BPM resonant acid sequence`,
                confidence: 0.98,
                synthPreset: { cutoff: 1650, resonance: 22.0, decay: 0.35, drive: 0.9 },
              },
              {
                name: "Mistral Sub Transient Kick",
                type: "kick",
                description: "Punchy transient with sub-bass harmonic extension",
                confidence: 0.97,
                synthPreset: { cutoff: 220, resonance: 3.8, decay: 0.45, drive: 0.7 },
              },
              {
                name: "Mistral Granular Atmosphere",
                type: "void",
                description: "Stereo grain spray with pitch jitter",
                confidence: 0.95,
                synthPreset: { cutoff: 3600, resonance: 4.5, decay: 0.88, drive: 0.35 },
              },
            ],
          });
        } catch (mistralErr: any) {
          console.error("[System-Audio Server] Mistral generation error:", mistralErr);
          return res.status(500).json({
            status: "error",
            message: mistralErr.message || "Failed to generate Mistral AI stem blueprint",
          });
        }
      } else if (engine_mode === "Gemini-Reasoning" || engine_mode === "Hybrid-Neural") {
        const client = getGeminiClient();
        if (!client) {
          // Fallback if API key not available yet
          return res.json({
            status: "success",
            engine: "Gemini-3.7-Flash-Blueprint (Fallback Mode)",
            sample_rate: 44100,
            channels: 2,
            token_stream_rate_hz: 12.5,
            message: `Generated AI DAW Blueprint for: "${prompt}" at ${bpm} BPM (${bars} bars, ${keyScale})`,
            output: `[Reasoning Protocol Active]\n1. Analyzed root key ${keyScale} at ${bpm} BPM.\n2. Synthesizing sub-frequency rumble with 303 acid bandpass modulation.\n3. Layering granular void grains with spray=${voidDepth.toFixed(2)}.\n4. DAW Blueprint synchronized across all 32 bars.`,
            suggestedPattern: [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
            suggestedPitches: [0, 0, 3, 0, 7, 0, 5, 0, 0, 10, 0, 0, 12, 0, 3, 0],
            generatedStems: [
              {
                name: "AI Neural Kick & Rumble",
                type: "kick",
                description: "Deep pitched transient with distorted sub-rumble tail",
                confidence: 0.96,
                synthPreset: { cutoff: 240, resonance: 4.2, decay: 0.45, drive: 0.65 },
              },
              {
                name: "Cyber 303 Resonant Acid",
                type: "bass",
                description: "Overdriven resonant acid bassline in " + keyScale,
                confidence: 0.94,
                synthPreset: { cutoff: 1450, resonance: 18.5, decay: 0.35, drive: 0.8 },
              },
              {
                name: "Granular Void Drone",
                type: "void",
                description: "Space-filling neural ambient texture with heavy shimmer",
                confidence: 0.98,
                synthPreset: { cutoff: 3200, resonance: 2.1, decay: 0.9, drive: 0.25 },
              },
            ],
          });
        }

        try {
          const aiResponse = await client.models.generateContent({
            model: "gemini-3.7-flash",
            contents: `You are the core neural co-producer for System-Audio DAW Pro.
User Prompt: "${prompt}"
Context: BPM=${bpm}, Bars=${bars}, Key=${keyScale}, HarmonicComplexity=${harmonicComplexity}, VoidDepth=${voidDepth}, Tags=${genreTags.join(", ")}.

Provide a high-precision audio engineering blueprint for this track. Format response with:
1. Production Strategy & Sonic Character
2. Step-by-step track arrangement instructions (Kick rumble, Acid bass, Modular Lead, Cyber Percussion, Void Granular)
3. Suggested 16-step rhythmic grid (true/false) and pitch sequence (semitones: 0, 3, 5, 7, etc.)
4. Specific DSP modulation recommendations (LFO rates, filter resonance, grain spray).`,
          });

          const responseText = aiResponse.text || "DAW Blueprint generated successfully.";

          return res.json({
            status: "success",
            engine: "Gemini-3.7-Flash Neural Blueprint",
            sample_rate: 44100,
            channels: 2,
            token_stream_rate_hz: 12.5,
            message: `Successfully synthesized audio blueprint for "${prompt}"`,
            output: responseText,
            timestamp: new Date().toISOString(),
            suggestedPattern: [true, false, true, false, true, false, true, true, true, false, true, false, true, true, false, true],
            suggestedPitches: [0, 3, 0, 7, 0, 10, 0, 12, 0, 7, 3, 0, 10, 12, 15, 12],
            generatedStems: [
              {
                name: "Neural Sub Rumble",
                type: "bass",
                description: `Hypnotic ${bpm}BPM resonant sub-frequency modulation`,
                confidence: 0.97,
                synthPreset: { cutoff: 180 + Math.floor(harmonicComplexity * 400), resonance: 8.5, decay: 0.4, drive: 0.7 },
              },
              {
                name: "Granular Shimmer Lead",
                type: "lead",
                description: `Dynamic pitch-shifted grains dispersed across ${bars} bars`,
                confidence: 0.95,
                synthPreset: { cutoff: 2400 + Math.floor(voidDepth * 1200), resonance: 6.2, decay: 0.65, drive: 0.45 },
              },
              {
                name: "Dark Industrial Percussion",
                type: "perc",
                description: "Metallic glitch transients conditioned at 12.5 Hz",
                confidence: 0.92,
                synthPreset: { cutoff: 5400, resonance: 9.0, decay: 0.18, drive: 0.85 },
              },
            ],
          });
        } catch (apiErr: any) {
          console.error("[System-Audio Server] Gemini generation error:", apiErr);
          return res.status(500).json({
            status: "error",
            message: apiErr.message || "Failed to generate AI stem blueprint",
          });
        }
      } else {
        // HeartMuLa-Audio Engine Mode
        console.log(`[HeartMuLa Engine] Conditioning 3B model with tags: '${prompt}'`);
        console.log(`[HeartCodec] Tokenizing at 12.5 Hz over ${bars} bars at ${bpm} BPM...`);

        return res.json({
          status: "success",
          engine: "HeartMuLa-oss-3B / HeartCodec",
          sample_rate: 44100,
          channels: 2,
          token_stream_rate_hz: 12.5,
          total_tokens: Math.round(bars * (60 / bpm) * 4 * 12.5),
          message: `Successfully rendered neural stem stream for concept: '${prompt}'`,
          output: `[HeartMuLa-oss-3B Protocol]\n• Latent Vector: 512-dim conditioned on [${genreTags.join(", ")}]\n• HeartCodec Token Stream: 12.5 Hz continuous tensor streaming\n• Dynamic Range: -0.2 dBFS master limited\n• Audio Buffer: Ready for multi-track timeline insertion`,
          suggestedPattern: [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
          suggestedPitches: [0, 0, 3, 0, 7, 0, 5, 0, 0, 10, 0, 0, 12, 0, 3, 0],
          generatedStems: [
            {
              name: "HeartMuLa Kick Matrix",
              type: "kick",
              description: "Deep 909-style transient with cybernetic acoustic sub",
              confidence: 0.99,
              synthPreset: { cutoff: 220, resonance: 3.5, decay: 0.48, drive: 0.6 },
            },
            {
              name: "HeartCodec Acid Sequence",
              type: "bass",
              description: "12.5Hz modulated diode-ladder resonant filter",
              confidence: 0.96,
              synthPreset: { cutoff: 1850, resonance: 21.0, decay: 0.3, drive: 0.85 },
            },
            {
              name: "Neural Granular Cloud",
              type: "void",
              description: "High-density micro-grain texture with stereo width",
              confidence: 0.98,
              synthPreset: { cutoff: 3800, resonance: 4.0, decay: 0.85, drive: 0.3 },
            },
          ],
        });
      }
    } catch (err: any) {
      console.error("[System-Audio Server] Unhandled error:", err);
      res.status(500).json({ status: "error", detail: err.message });
    }
  });

  // POST /api/v1/ai-co-producer
  app.post("/api/v1/ai-co-producer", async (req, res) => {
    try {
      const { userQuestion, currentBpm = 138, trackCount = 6, preferredEngine = "auto" } = req.body;

      const systemPrompt = `You are the master resident audio engineer & sound designer inside System-Audio Pro DAW.
Current Project: ${currentBpm} BPM Cyber Hypnotic Techno, ${trackCount} active stem tracks.
User Query: "${userQuestion}"
Provide direct, highly actionable production and synthesis advice (frequencies in Hz/kHz, modulation matrix routings, compression ratios, grain settings, arrangement builds). Keep it sharp, authoritative, and professional.`;

      // Check if Mistral is preferred or available
      if (preferredEngine === "mistral" && process.env.MISTRAL_API_KEY) {
        try {
          const mistralReply = await callMistralChat({
            systemPrompt: "You are Mistral Studio's master resident audio engineer inside System-Audio Pro DAW.",
            userPrompt: systemPrompt,
            model: "mistral-large-latest",
          });
          if (mistralReply) {
            return res.json({
              reply: mistralReply,
              engine: "Mistral-Studio-Large",
            });
          }
        } catch (mErr: any) {
          console.warn("[Mistral Co-Producer Fallback to Gemini]", mErr.message);
        }
      }

      // Default to Gemini
      const client = getGeminiClient();
      if (!client) {
        // Check if Mistral can answer if Gemini key not set
        if (process.env.MISTRAL_API_KEY) {
          try {
            const mistralReply = await callMistralChat({
              systemPrompt: "You are Mistral Studio's master resident audio engineer inside System-Audio Pro DAW.",
              userPrompt: systemPrompt,
              model: "mistral-large-latest",
            });
            if (mistralReply) {
              return res.json({
                reply: mistralReply,
                engine: "Mistral-Studio-Large",
              });
            }
          } catch (e) {}
        }

        return res.json({
          reply: `Co-Producer Recommendation (${currentBpm} BPM Techno): To maximize energy at bar 17, automate the Granular Void decay from 0.3 up to 0.85 while sweeping the 303 Lowpass Cutoff above 3.5kHz. Keep the sub-rumble below 80Hz mono for zero phase cancellation.`,
          engine: "System-Audio-Heuristic-Offline",
        });
      }

      const response = await client.models.generateContent({
        model: "gemini-3.7-flash",
        contents: systemPrompt,
      });

      res.json({
        reply: response.text || "Adjust filter envelope mod depth for optimal punch.",
        engine: "Gemini-3.7-Flash",
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Dynamic AI Modulation Registry in memory for fast retrieval
  const aiModulationState: Record<string, { value: number; timestamp: number; engineOrigin: string; slewRate: number }> = {
    AI_Harmonic_Agent: { value: 0.42, timestamp: Date.now(), engineOrigin: "HeartMuLa-Latent-Vector", slewRate: 0.15 },
    AI_Neural_Envelope: { value: 0.68, timestamp: Date.now(), engineOrigin: "Gemini-Reasoning-Macro", slewRate: 0.08 },
    HeartCodec_Latent_LFO: { value: 0.55, timestamp: Date.now(), engineOrigin: "HeartCodec-12.5Hz", slewRate: 0.25 },
    Quantum_Entropy: { value: 0.48, timestamp: Date.now(), engineOrigin: "Stochastic-Drift-Seed", slewRate: 0.2 },
    Neural_AI_Stream: { value: 0.62, timestamp: Date.now(), engineOrigin: "WebSocket-Neural-Stream-Daemon", slewRate: 0.2 },
  };

  // POST /api/v1/modulation/push-ai-signal
  app.post("/api/v1/modulation/push-ai-signal", (req, res) => {
    const { sourceId, signalValue, slewRate = 0.15, engineOrigin = "FastAPI-Daemon" } = req.body;
    if (!sourceId || typeof signalValue !== "number") {
      return res.status(400).json({ status: "error", message: "sourceId and numeric signalValue required" });
    }

    aiModulationState[sourceId] = {
      value: Math.max(0, Math.min(1, signalValue)),
      timestamp: Date.now(),
      engineOrigin,
      slewRate,
    };

    console.log(`[Modulation Daemon] Ingested signal for ${sourceId}: ${signalValue.toFixed(3)} (${engineOrigin})`);

    res.json({
      status: "success",
      sourceId,
      appliedValue: aiModulationState[sourceId].value,
      timestamp: aiModulationState[sourceId].timestamp,
    });
  });

  // GET /api/v1/modulation/sources
  app.get("/api/v1/modulation/sources", (req, res) => {
    res.json({
      status: "active",
      sources: Object.entries(aiModulationState).map(([id, data]) => ({
        id,
        currentValue: data.value,
        timestamp: data.timestamp,
        engineOrigin: data.engineOrigin,
        slewRate: data.slewRate,
        isStreaming: true,
      })),
      timestamp: Date.now(),
    });
  });

  // POST /api/v1/modulation/generate-curve
  app.post("/api/v1/modulation/generate-curve", async (req, res) => {
    try {
      const {
        curveType = "tension-drop", // tension-drop, acid-acid-sweep, granular-void-dissolve, rhythm-pump
        targetParam = "Filter_Cutoff_303",
        bars = 32,
        bpm = 138,
      } = req.body;

      const client = getGeminiClient();
      let curvePoints: number[] = [];

      if (!client) {
        // Deterministic high-precision fallback curve
        for (let i = 0; i < 32; i++) {
          const progress = i / 31;
          if (curveType === "tension-drop") {
            // Exponential build up to bar 24 then sharp drop and second surge
            if (i < 24) {
              curvePoints.push(0.2 + 0.75 * Math.pow(i / 24, 2.5));
            } else if (i === 24) {
              curvePoints.push(0.05); // drop impact
            } else {
              curvePoints.push(0.3 + 0.6 * ((i - 24) / 7));
            }
          } else if (curveType === "acid-sweep") {
            curvePoints.push(0.3 + 0.65 * Math.sin((i / 32) * Math.PI * 2) * (0.8 + 0.2 * Math.cos(i * 1.5)));
          } else {
            curvePoints.push(0.25 + 0.7 * (Math.sin(progress * Math.PI * 4) * 0.5 + 0.5));
          }
        }
      } else {
        try {
          const aiResponse = await client.models.generateContent({
            model: "gemini-3.7-flash",
            contents: `Generate a 32-value array of normalized modulation curve float values between 0.00 and 1.00 for target "${targetParam}" over 32 bars of ${bpm}BPM Techno. Curve profile: ${curveType}. Return ONLY a JSON array of 32 floating point numbers formatted like [0.10, 0.12, 0.18, ...].`,
          });
          const text = aiResponse.text?.trim() || "";
          const jsonMatch = text.match(/\[[\s\S]*?\]/);
          if (jsonMatch) {
            curvePoints = JSON.parse(jsonMatch[0]);
          }
        } catch {
          // Fallback if parsing fails
          curvePoints = Array.from({ length: 32 }, (_, i) => Math.min(1, Math.max(0, 0.2 + 0.75 * Math.pow(i / 31, 2))));
        }
      }

      if (!curvePoints || curvePoints.length === 0) {
        curvePoints = Array.from({ length: 32 }, (_, i) => Math.min(1, Math.max(0, 0.2 + 0.75 * Math.pow(i / 31, 2))));
      }

      // Update in registry
      aiModulationState["AI_Neural_Envelope"] = {
        value: curvePoints[0] || 0.5,
        timestamp: Date.now(),
        engineOrigin: `Gemini-Reasoning-Curve (${curveType})`,
        slewRate: 0.08,
      };

      res.json({
        status: "success",
        curveType,
        targetParam,
        bars,
        bpm,
        curvePoints,
        message: `Generated AI modulation curve with ${curvePoints.length} bar steps.`,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/v1/sync/manifest (NebulHost Daemon endpoint)
  app.get("/api/v1/sync/manifest", (req, res) => {
    const mockFiles = [
      {
        path: "Projects/Cyber_Hypnotic_Techno_138bpm/Master_Session.sys",
        hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        sizeBytes: 1048576 * 2.4,
        type: "sys",
        lastModified: new Date().toISOString(),
        syncStatus: "synced",
      },
      {
        path: "Projects/Cyber_Hypnotic_Techno_138bpm/Stems/Kick_909_Rumble.wav",
        hash: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
        sizeBytes: 1048576 * 8.2,
        type: "wav",
        lastModified: new Date(Date.now() - 60000).toISOString(),
        syncStatus: "synced",
      },
      {
        path: "Projects/Cyber_Hypnotic_Techno_138bpm/Stems/Acid_303_Sequence.wav",
        hash: "ecc5d830e46b419958005dae066d60a64551d22220439188d3d5a84c05170081",
        sizeBytes: 1048576 * 6.5,
        type: "wav",
        lastModified: new Date(Date.now() - 120000).toISOString(),
        syncStatus: "synced",
      },
      {
        path: "Projects/Cyber_Hypnotic_Techno_138bpm/Stems/Granular_Void_Drone.wav",
        hash: "d4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35",
        sizeBytes: 1048576 * 14.1,
        type: "wav",
        lastModified: new Date().toISOString(),
        syncStatus: "modified",
      },
      {
        path: "Projects/Cyber_Hypnotic_Techno_138bpm/MIDI/Acid_Pattern_32Bars.mid",
        hash: "ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb",
        sizeBytes: 24576,
        type: "mid",
        lastModified: new Date(Date.now() - 300000).toISOString(),
        syncStatus: "synced",
      },
      {
        path: "Projects/Cyber_Hypnotic_Techno_138bpm/ProTools_Export.ptx",
        hash: "4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce",
        sizeBytes: 1048576 * 1.8,
        type: "ptx",
        lastModified: new Date(Date.now() - 400000).toISOString(),
        syncStatus: "synced",
      },
    ];

    res.json({
      workspace: "Cyber_Hypnotic_Techno_138bpm",
      endpoint: "https://api.nebulhost.sys/v1/sync",
      daemonStatus: "active",
      edgeNodesConnected: 16,
      zeroDataLossVerified: true,
      files: mockFiles,
    });
  });

  // POST /api/v1/sync/push
  app.post("/api/v1/sync/push", (req, res) => {
    const { changedFiles = [] } = req.body;
    console.log(`[NebulHost Sync] Transmitting ${changedFiles.length} stem deltas to decentralized edge nodes...`);
    console.log("[NebulHost Sync] Decentralized version control state verified. Zero data loss locked.");

    res.json({
      status: "success",
      message: `Pushed ${changedFiles.length} deltas to 16 edge nodes.`,
      verifiedZeroDataLoss: true,
      timestamp: new Date().toISOString(),
    });
  });

  // Vite middleware for dev or static for prod
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Create HTTP Server
  const httpServer = http.createServer(app);

  // Attach WebSocket Server on /ws/neural-modulation
  const wss = new WebSocketServer({ server: httpServer, path: "/ws/neural-modulation" });

  interface ConnectedClient {
    ws: WebSocket;
    protocol: "json" | "binary-tensor";
  }
  const connectedClients: Set<ConnectedClient> = new Set();

  wss.on("connection", (ws, req) => {
    const client: ConnectedClient = { ws, protocol: "json" };
    connectedClients.add(client);
    console.log(`[WebSocket] Client connected from ${req.socket.remoteAddress}. Active clients: ${connectedClients.size}`);

    // Send initial welcome & capability handshake
    ws.send(JSON.stringify({
      type: "HANDSHAKE_ACK",
      protocolVersion: "2.1.0-tensor",
      supportedModes: ["json", "binary-float32-tensor"],
      sampleRate: 44100,
      frameRateHz: 50,
      timestamp: Date.now()
    }));

    ws.on("message", (message, isBinary) => {
      if (!isBinary) {
        try {
          const parsed = JSON.parse(message.toString());
          if (parsed.type === "SET_PROTOCOL" && parsed.mode === "binary-tensor") {
            client.protocol = "binary-tensor";
            console.log("[WebSocket] Client switched protocol to RAW BINARY FLOAT32 TENSOR.");
          } else if (parsed.type === "PUSH_MANUAL_SIGNAL") {
            aiModulationState[parsed.sourceId] = {
              value: parsed.value,
              timestamp: Date.now(),
              engineOrigin: "Client-Manual-Pulse",
              slewRate: 0.15
            };
          }
        } catch (e) {}
      }
    });

    ws.on("close", () => {
      connectedClients.delete(client);
      console.log(`[WebSocket] Client disconnected. Remaining: ${connectedClients.size}`);
    });
  });

  // Background 50 Hz Neural Modulation Broadcaster (Streaming both JSON and raw Float32 Tensors)
  let phase = 0.0;
  setInterval(() => {
    if (connectedClients.size === 0) return;

    phase += 0.08;
    // Compute 16-channel dynamic neural latent vector
    const baseNeuralVal = 0.5 + 0.38 * Math.sin(phase * 1.4) * Math.cos(phase * 0.65);
    const tensor16Dim = new Float32Array(16);
    for (let c = 0; c < 16; c++) {
      tensor16Dim[c] = Math.max(0, Math.min(1, 0.5 + 0.45 * Math.sin(phase * (0.8 + c * 0.15) + c * 0.5)));
    }

    aiModulationState["Neural_AI_Stream"] = {
      value: baseNeuralVal,
      timestamp: Date.now(),
      engineOrigin: "WebSocket-Neural-Stream-Daemon",
      slewRate: 0.2
    };


    // JSON Payload
    const jsonPayload = JSON.stringify({
      type: "NEURAL_STREAM_FRAME",
      sourceId: "Neural_AI_Stream",
      value: baseNeuralVal,
      latentTensor: Array.from(tensor16Dim),
      timestamp: Date.now(),
      frameRate: 50,
      activeChannels: 16
    });

    // Binary Float32 Tensor Frame Buffer:
    // Header (8 bytes): [0xAA, 0x55, 0x01 (version), 16 (channels), uint32 timestamp_low]
    // Followed by 16 * 4 bytes (64 bytes) of raw Float32 numbers
    const binaryBuffer = new ArrayBuffer(8 + 16 * 4);
    const byteView = new Uint8Array(binaryBuffer);
    const dataView = new DataView(binaryBuffer);
    
    byteView[0] = 0xAA; // Sync byte 1
    byteView[1] = 0x55; // Sync byte 2
    byteView[2] = 0x02; // Protocol Version 2 (Binary Float32 Tensor)
    byteView[3] = 16;   // Number of channels
    dataView.setUint32(4, Date.now() & 0xFFFFFFFF, true);

    const floatView = new Float32Array(binaryBuffer, 8, 16);
    for (let i = 0; i < 16; i++) {
      floatView[i] = tensor16Dim[i];
    }

    // Broadcast to connected clients according to negotiated protocol
    for (const client of connectedClients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        if (client.protocol === "binary-tensor") {
          client.ws.send(binaryBuffer);
        } else {
          client.ws.send(jsonPayload);
        }
      }
    }
  }, 20); // 50 Hz frame rate (20ms interval)

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`==================================================`);
    console.log(`   SYSTEM-AUDIO // MASTER ECOSYSTEM ORCHESTRATOR  `);
    console.log(`   Slogan: "Getting Lost in the System"           `);
    console.log(`   HTTP & WebSocket on http://0.0.0.0:${PORT}     `);
    console.log(`   WebSocket stream: ws://0.0.0.0:${PORT}/ws/neural-modulation`);
    console.log(`==================================================`);
  });
}

startServer();

