
const axios = require("axios");

const OLLAMA_URL = "http://localhost:11434";
const CHAT_MODEL = "llama3.2:3b";
const EMBEDDING_MODEL = "nomic-embed-text";

// Generate AI chatbot and quiz answers using Ollama
async function generateAnswer(prompt, options = {}) {
    try {
        const requestData = {
            model: CHAT_MODEL,
            prompt: prompt,
            stream: false,
            options: {
                num_predict: 2500,
                temperature: options.format === "json" ? 0.1 : 0.3,
                num_ctx: 4096
            }
        };

        // Enforce JSON output only when requested by quiz generation
        if (options.format === "json") {
            requestData.format = "json";
        }

        const response = await axios.post(
            `${OLLAMA_URL}/api/generate`,
            requestData,
            {
                timeout: 240000
            }
        );

        if (!response.data || typeof response.data.response !== "string") {
            throw new Error("Invalid response received from Ollama.");
        }

        return response.data.response.trim();

    } catch (error) {
        console.error(
            "Ollama Chat Error:",
            error.response?.data || error.message
        );

        throw new Error("Unable to generate AI answer using Ollama");
    }
}

// Generate embeddings for the knowledge base
async function generateEmbedding(text) {
    try {
        const response = await axios.post(
            `${OLLAMA_URL}/api/embed`,
            {
                model: EMBEDDING_MODEL,
                input: text
            },
            {
                timeout: 120000
            }
        );

        if (
            !response.data ||
            !Array.isArray(response.data.embeddings) ||
            !response.data.embeddings[0]
        ) {
            throw new Error("Invalid embedding response from Ollama.");
        }

        return response.data.embeddings[0];

    } catch (error) {
        console.error(
            "Ollama Embedding Error:",
            error.response?.data || error.message
        );

        throw new Error("Unable to generate embedding");
    }
}

module.exports = {
    generateAnswer,
    generateEmbedding
};
