import {
  createEmbedding,
  cosineSimilarity,
  embeddingToMatchScore,
} from "@/lib/embeddings/similarity";
import { saveEmbedding } from "@/lib/db";
import type { ContextMatch } from "@/lib/types/campaign";

export async function matchContext(
  productText: string,
  videoText: string,
  productId: string,
  videoId: string
): Promise<ContextMatch> {
  const [productVector, videoVector] = await Promise.all([
    createEmbedding(productText),
    createEmbedding(videoText),
  ]);

  const similarity = cosineSimilarity(productVector, videoVector);
  const match_score = embeddingToMatchScore(similarity);

  const [productEmbeddingId, videoEmbeddingId] = await Promise.all([
    saveEmbedding("product", productId, productVector),
    saveEmbedding("video", videoId, videoVector),
  ]);

  return {
    match_score,
    product_embedding_id: productEmbeddingId,
    video_embedding_id: videoEmbeddingId,
  };
}
