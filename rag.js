
const OLLAMA_URL = process.env.OLLAMA_URL;
const EMBED_MODEL = process.env.OLLAMA_EMBEDDING_MODEL;

// Generate embeddings using Ollama
async function createEmbedding(text) {
    const response = await fetch(`${OLLAMA_URL}/api/embed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: EMBED_MODEL,
            input: text
        })
    });

    if (!response.ok) {
        throw new Error("Embedding generation failed");
    }

    const data = await response.json();
    return data.embeddings[0];
}

// Divide notes into smaller chunks 
function splitIntoChunks(text, chunkSize = 800, overlap = 100) {
    const words = text.split(/\s+/).filter(Boolean);
    const chunks = [];

    for (let i = 0; i < words.length; i += chunkSize - overlap) {
        const chunk = words.slice(i, i + chunkSize).join(" ");

        if (chunk.trim()) {
            chunks.push(chunk);
        }
    }

    return chunks;
}

// Calculate cosine similarity
function cosineSimilarity(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
        return 0;
    }

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    if (!normA || !normB) return 0;

    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Retrieve relevant notes for a student
async function retrieveRelevantChunks(studentId, question, limit = 3) {
    const db = require("./config/db");

    const questionEmbedding = await createEmbedding(question);

    const [rows] = await db.execute(
        `SELECT chunk_text, embedding
         FROM document_chunks
         WHERE student_id = ?`,
        [studentId]
    );

    const results = rows.map(row => {
        const storedEmbedding = JSON.parse(row.embedding);

        return {
            text: row.chunk_text,
            score: cosineSimilarity(
                questionEmbedding,
                storedEmbedding
            )
        };
    });

    return results
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .filter(item => item.score > 0)
        .map(item => item.text);
}

module.exports = {
    createEmbedding,
    splitIntoChunks,
    cosineSimilarity,
    retrieveRelevantChunks
};
