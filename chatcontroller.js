const OpenAI = require("openai");

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

const askAI = async (req, res) => {

    try {

        const {
            question,
            subject,
            academic_level
        } = req.body;

        if (!question || !question.trim()) {

            return res.status(400).json({
                message: "Question is required"
            });

        }

        const prompt = `
You are a friendly AI Learning Assistant
for school students.

Student Class:
${academic_level || "Class 5"}

Selected Subject:
${subject || "General"}

Student Question:
${question}

Explain the answer in a very simple
and friendly way.

Rules:

1. Keep the explanation suitable for
   Classes 1 to 5.

2. Use simple English.

3. Avoid difficult words.

4. Give a small example when useful.

5. For Mathematics, show the steps.

6. For English, give simple examples.

7. For Science and EVS, use
   everyday examples.

8. For SST and Geography, explain
   in a simple school-level way.

9. For Computer, explain concepts
   using simple examples.

10. For General Knowledge, keep
    the answer short and clear.

11. If the question is about another
    school subject, answer helpfully.

12. Do not give university-level
    explanations.

13. Encourage the student to learn.

14. Do not make the answer unnecessarily long.
`;

        const response = await client.responses.create({

            model: "gpt-6-luna",

            input: prompt

        });

        res.json({

            answer: response.output_text

        });

    }

    catch (error) {

        console.error(
            "AI Error:",
            error
        );

        res.status(500).json({

            message:
                "AI could not answer the question"

        });

    }

};

module.exports = {
    askAI
};