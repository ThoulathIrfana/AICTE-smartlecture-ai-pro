import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText, generateObject } from "ai";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB inline cap for AI Gateway

async function getGateway() {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const { createAiGatewayProvider } = await import("./ai-gateway.server");
  return createAiGatewayProvider(key);
}

export const createLecture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        title: z.string().min(1).max(200),
        audioPath: z.string().min(1),
        language: z.string().default("en"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("lectures")
      .insert({
        user_id: context.userId,
        title: data.title,
        audio_path: data.audioPath,
        language: data.language,
        status: "uploaded",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const listLectures = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("lectures")
      .select("id,title,status,language,created_at,summary")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getLecture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("lectures")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Lecture not found");
    return row;
  });

export const deleteLecture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // Fetch audio_path first so we can remove storage file too
    const { data: lec } = await context.supabase
      .from("lectures")
      .select("audio_path")
      .eq("id", data.id)
      .maybeSingle();

    const { error } = await context.supabase
      .from("lectures")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);

    // Best-effort delete the audio file from storage
    if (lec?.audio_path) {
      await context.supabase.storage.from("lectures").remove([lec.audio_path]);
    }

    return { success: true };
  });

export const renameLecture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        title: z.string().min(1).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("lectures")
      .update({ title: data.title })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

/**
 * Maps any audio MIME type to one that the @ai-sdk/openai-compatible SDK
 * accepts. The SDK only handles 'audio/wav' and 'audio/mp3'/'audio/mpeg'.
 * The AI Gateway (Gemini) can handle OGG, M4A, AAC etc., so we normalise
 * to 'audio/mpeg' for non-WAV types and let the gateway deal with the actual format.
 */
function normalizeAudioMediaType(raw: string): "audio/mpeg" | "audio/wav" {
  const t = raw.toLowerCase();
  if (t === "audio/wav" || t === "audio/x-wav") return "audio/wav";
  // Everything else (ogg, aac, m4a, mp4, flac …) → mpeg
  return "audio/mpeg";
}

async function fetchAudioBytes(audioPath: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("lectures").download(audioPath);
  if (error || !data) throw new Error(error?.message ?? "Failed to read audio");
  const buf = new Uint8Array(await data.arrayBuffer());
  if (buf.byteLength > MAX_AUDIO_BYTES) {
    throw new Error(
      `Audio file is too large (${(buf.byteLength / 1024 / 1024).toFixed(1)} MB). Max 25 MB for in-browser AI transcription.`,
    );
  }
  const rawType = data.type || "audio/mpeg";
  const mediaType = normalizeAudioMediaType(rawType);
  return { buf, mediaType };
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  ta: "Tamil",
  hi: "Hindi",
  te: "Telugu",
  ml: "Malayalam",
};

export const transcribeLecture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: lec, error } = await context.supabase
      .from("lectures")
      .select("id,audio_path,language")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !lec) throw new Error(error?.message ?? "Lecture not found");
    if (!lec.audio_path) throw new Error("No audio file attached");

    await context.supabase.from("lectures").update({ status: "transcribing" }).eq("id", lec.id);

    const { buf, mediaType } = await fetchAudioBytes(lec.audio_path);
    const gateway = await getGateway();
    const langName = LANGUAGE_NAMES[lec.language] ?? "English";

    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are a lecture transcription engine. Transcribe the following audio into ${langName} verbatim. Preserve technical terms. Add paragraph breaks every few sentences. Do NOT summarize. Output ONLY the transcript text.`,
            },
            { type: "file", data: buf, mediaType },
          ],
        },
      ],
    });

    const transcript = text.trim();
    const { error: upErr } = await context.supabase
      .from("lectures")
      .update({ transcript, status: "transcribed" })
      .eq("id", lec.id);
    if (upErr) throw new Error(upErr.message);
    return { transcript };
  });

export const summarizeLecture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: lec, error } = await context.supabase
      .from("lectures")
      .select("id,transcript,language")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !lec) throw new Error(error?.message ?? "Lecture not found");
    if (!lec.transcript) throw new Error("Transcribe the lecture first.");

    const gateway = await getGateway();
    const langName = LANGUAGE_NAMES[lec.language] ?? "English";
    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      prompt: `You are an expert study-notes generator. Read the lecture transcript below and produce study notes in ${langName} as Markdown with these sections:

## Quick Summary
(3–5 sentences capturing the essence)

## Detailed Summary
(structured paragraphs)

## Key Concepts
- bullet list

## Important Definitions
- term — definition

## Formulas / Equations (if any)

## Exam Points
- bullet list of likely exam-worthy points

TRANSCRIPT:
"""
${lec.transcript.slice(0, 60000)}
"""`,
    });

    const summary = text.trim();
    await context.supabase.from("lectures").update({ summary }).eq("id", lec.id);
    return { summary };
  });

const QuizSchema = z.object({
  mcqs: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        answerIndex: z.number().int().min(0).max(3),
        explanation: z.string(),
      }),
    )
    .min(5),
  short: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .min(3),
  long: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .min(2),
});

export type Quiz = z.infer<typeof QuizSchema>;

export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: lec, error } = await context.supabase
      .from("lectures")
      .select("id,transcript,language")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !lec) throw new Error(error?.message ?? "Lecture not found");
    if (!lec.transcript) throw new Error("Transcribe the lecture first.");

    const gateway = await getGateway();
    const langName = LANGUAGE_NAMES[lec.language] ?? "English";

    const { object } = await generateObject({
      model: gateway("google/gemini-3-flash-preview"),
      schema: QuizSchema,
      prompt: `Create a study quiz in ${langName} from the lecture transcript below.
- 10 multiple-choice questions (4 options each, exactly one correct, with explanation)
- 5 short-answer questions (1–2 sentence answer)
- 5 long-answer questions (paragraph answer)

TRANSCRIPT:
"""
${lec.transcript.slice(0, 60000)}
"""`,
    });

    await context.supabase.from("lectures").update({ quiz: object }).eq("id", lec.id);
    return object;
  });