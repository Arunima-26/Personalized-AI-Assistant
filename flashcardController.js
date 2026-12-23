
const { generateAnswer } = require("../config/ollama");

// Parse JSON returned by Ollama
function parseFlashcardResponse(aiResponse) {
    const cleaned = String(aiResponse || "")
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
        throw new Error("AI did not return valid JSON.");
    }

    const jsonText = cleaned
        .substring(start, end + 1)
        .replace(/,\s*([}\]])/g, "$1");

    return JSON.parse(jsonText);
}

// Validate generated flashcards
function validateFlashcards(data, count) {
    if (
        !data ||
        !Array.isArray(data.flashcards) ||
        data.flashcards.length !== count
    ) {
        throw new Error("Incorrect number of flashcards returned.");
    }

    for (const card of data.flashcards) {
        if (
            typeof card.question !== "string" ||
            !card.question.trim() ||
            typeof card.answer !== "string" ||
            !card.answer.trim()
        ) {
            throw new Error("AI returned an invalid flashcard.");
        }
    }

    return data;
}

// Generate flashcards using Ollama
async function generateFlashcards(req, res) {
    try {
        const {
            subject,
            topic,
            academic_level,
            numberOfCards
        } = req.body;

        if (!subject || !topic) {
            return res.status(400).json({
                success: false,
                message: "Subject and topic are required."
            });
        }

        const classLevel = academic_level || "Beginner";

        const classMatch = String(classLevel).match(/10|[1-9]/);

        if (
            classLevel !== "Beginner" &&
            (!classMatch ||
                Number(classMatch[0]) < 1 ||
                Number(classMatch[0]) > 10)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid class from Class 1 to Class 10."
            });
        }

        const count = Math.min(
            Math.max(Number(numberOfCards) || 5, 1),
            20
        );

        const prompt = `
You are LearnPath, an expert AI learning assistant.

Generate exactly ${count} educational flashcards.

STUDENT INFORMATION:
Class: ${classLevel}
Subject: ${subject}
Topic: ${topic}

RULES:
1. Generate exactly ${count} flashcards.
2. Each flashcard must contain one clear question.
3. Each answer must be accurate and easy to understand.
4. Match the student's academic level.
5. Use simple language and short explanations.
6. Avoid repeating questions.
7. Focus on important concepts, definitions and facts.

IMPORTANT JSON RULES:
- Return only one valid JSON object.
- Do not include Markdown or code fences.
- Use double quotes for all keys and strings.
- Do not add comments or trailing commas.
- Do not write text outside the JSON.

Use exactly this structure:

{
  "flashcards": [
    {
      "question": "What is a computer?",
      "answer": "A computer is an electronic device that processes data."
    }
  ]
}
`;

        let flashcards = null;
        let lastError = null;

        // Retry once if Ollama returns invalid JSON
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                let currentPrompt = prompt;

                if (attempt === 2) {
                    currentPrompt += `
Your previous response was invalid.
Generate the complete response again.
Return exactly ${count} flashcards.
Return only valid JSON.`;
                }

                const aiResponse = await generateAnswer(currentPrompt);

                flashcards = validateFlashcards(
                    parseFlashcardResponse(aiResponse),
                    count
                );

                break;

            } catch (error) {
                lastError = error;

                console.error(
                    `Flashcard attempt ${attempt} failed:`,
                    error.message
                );
            }
        }

        if (!flashcards) {
            throw lastError || new Error("Flashcard generation failed.");
        }

        return res.json({
            success: true,
            subject,
            topic,
            academic_level: classLevel,
            flashcards: flashcards.flashcards
        });

    } catch (error) {
        console.error("Flashcard Generation Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate flashcards. Please try again."
        });
    }
}

module.exports = { generateFlashcards };
