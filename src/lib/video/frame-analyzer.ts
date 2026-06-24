import { execFile } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import { chatJSON, getOpenAIClient, getOpenAIModel } from "@/lib/openai/client";
import { FRAME_ANALYSIS_PROMPT } from "@/lib/openai/prompts";
import type { FrameAnalysis, YouTubeVideo } from "@/lib/types/campaign";

const execFileAsync = promisify(execFile);

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function extractFramesWithYtdlp(
  videoId: string,
  outputDir: string,
  frameCount = 8
): Promise<string[]> {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const outTemplate = path.join(outputDir, "frame_%03d.jpg");

  await execFileAsync("yt-dlp", [
    "-f",
    "best[height<=480]",
    "--no-playlist",
    "-o",
    path.join(outputDir, "video.%(ext)s"),
    url,
  ], { timeout: 120000 });

  const files = await fs.readdir(outputDir);
  const videoFile = files.find((f) => f.startsWith("video."));
  if (!videoFile) throw new Error("Download failed");

  const videoPath = path.join(outputDir, videoFile);
  await execFileAsync("ffmpeg", [
    "-i",
    videoPath,
    "-vf",
    `fps=1/${Math.max(1, Math.floor(60 / frameCount))}`,
    "-frames:v",
    String(frameCount),
    outTemplate,
  ], { timeout: 60000 });

  const frames = (await fs.readdir(outputDir))
    .filter((f) => f.startsWith("frame_") && f.endsWith(".jpg"))
    .sort()
    .map((f) => path.join(outputDir, f));

  return frames;
}

async function fetchStoryboardUrls(videoId: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://www.youtube.com/watch?v=${videoId}`,
      { headers: { "User-Agent": "Mozilla/5.0" } }
    );
    const html = await res.text();
    const match = html.match(/"storyboard"[^[]*\[([^\]]+)\]/);
    if (!match) return [];
    const urls = [...match[1].matchAll(/"(https:[^"]+)"/g)].map((m) => m[1]);
    return urls.slice(0, 4);
  } catch {
    return [];
  }
}

async function analyzeFramesWithVision(
  framePaths: string[],
  video: Pick<YouTubeVideo, "title" | "description" | "duration_seconds">
): Promise<FrameAnalysis> {
  const openai = getOpenAIClient();
  const imageContents = await Promise.all(
    framePaths.slice(0, 8).map(async (fp) => {
      const buf = await fs.readFile(fp);
      return {
        type: "image_url" as const,
        image_url: {
          url: `data:image/jpeg;base64,${buf.toString("base64")}`,
          detail: "low" as const,
        },
      };
    })
  );

  if (imageContents.length === 0) {
    return fallbackFrameAnalysis(video, "fallback");
  }

  const response = await openai.chat.completions.create({
    model: getOpenAIModel(),
    messages: [
      { role: "system", content: FRAME_ANALYSIS_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: JSON.stringify({
              title: video.title,
              description: video.description?.slice(0, 500),
              duration_seconds: video.duration_seconds,
              frame_count: imageContents.length,
            }),
          },
          ...imageContents,
        ],
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.2,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) return fallbackFrameAnalysis(video, "fallback");

  const parsed = JSON.parse(content) as FrameAnalysis;
  return {
    status: "live",
    mindset_score: parsed.mindset_score ?? 60,
    visual_topics: parsed.visual_topics ?? [],
    unsafe_visual_flags: parsed.unsafe_visual_flags ?? [],
    placement_moments: parsed.placement_moments ?? defaultPlacementMoments(video.duration_seconds),
    ai_slop_likelihood: parsed.ai_slop_likelihood ?? "low",
    on_screen_text: parsed.on_screen_text ?? [],
  };
}

function defaultPlacementMoments(durationSeconds?: number) {
  const dur = durationSeconds ?? 600;
  return [
    { timestamp_sec: 0, label: "Hook", rationale: "Pre-roll at video start for maximum reach" },
    {
      timestamp_sec: Math.floor(dur * 0.5),
      label: "Mid-roll",
      rationale: "Mid-point engagement peak",
    },
    {
      timestamp_sec: Math.floor(dur * 0.85),
      label: "Close",
      rationale: "Conclusion segment for recall",
    },
  ];
}

function fallbackFrameAnalysis(
  video: Pick<YouTubeVideo, "title" | "description" | "duration_seconds" | "thumbnail_url">,
  status: FrameAnalysis["status"]
): FrameAnalysis {
  const topics = [video.title.split(/[|:–-]/)[0]?.trim() ?? "General"].filter(Boolean);
  return {
    status,
    mindset_score: 55,
    visual_topics: topics,
    unsafe_visual_flags: [],
    placement_moments: defaultPlacementMoments(video.duration_seconds),
    ai_slop_likelihood: "low",
    on_screen_text: [],
  };
}

export async function analyzeVideoFrames(
  video: YouTubeVideo
): Promise<FrameAnalysis> {
  const tmpDir = path.join("/tmp", "ashgita-frames", video.video_id);
  await fs.mkdir(tmpDir, { recursive: true });

  const hasYtdlp = await fileExists("/usr/local/bin/yt-dlp") ||
    await fileExists("/opt/homebrew/bin/yt-dlp") ||
    await (async () => {
      try {
        await execFileAsync("which", ["yt-dlp"]);
        return true;
      } catch {
        return false;
      }
    })();

  const hasFfmpeg = await (async () => {
    try {
      await execFileAsync("which", ["ffmpeg"]);
      return true;
    } catch {
      return false;
    }
  })();

  try {
    if (hasYtdlp && hasFfmpeg) {
      const frames = await extractFramesWithYtdlp(video.video_id, tmpDir);
      if (frames.length > 0) {
        return analyzeFramesWithVision(frames, video);
      }
    }

    const storyboard = await fetchStoryboardUrls(video.video_id);
    if (storyboard.length > 0) {
      const localPaths: string[] = [];
      for (let i = 0; i < storyboard.length; i++) {
        const res = await fetch(storyboard[i]);
        if (!res.ok) continue;
        const fp = path.join(tmpDir, `sb_${i}.jpg`);
        await fs.writeFile(fp, Buffer.from(await res.arrayBuffer()));
        localPaths.push(fp);
      }
      if (localPaths.length > 0) {
        const result = await analyzeFramesWithVision(localPaths, video);
        return { ...result, status: "live" };
      }
    }

    if (video.thumbnail_url) {
      const res = await fetch(video.thumbnail_url);
      if (res.ok) {
        const fp = path.join(tmpDir, "thumb.jpg");
        await fs.writeFile(fp, Buffer.from(await res.arrayBuffer()));
        const result = await analyzeFramesWithVision([fp], video);
        return { ...result, status: "fallback" };
      }
    }

    return fallbackFrameAnalysis(video, "fallback");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function understandVideo(
  video: YouTubeVideo
): Promise<FrameAnalysis> {
  return analyzeVideoFrames(video);
}
