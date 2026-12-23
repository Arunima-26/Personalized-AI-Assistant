
const express = require("express");
const multer = require("multer");
const pdf = require("pdf-parse");
const mammoth = require("mammoth");

const db = require("./config/db");
const auth = require("./middleware/auth");

const {
    createEmbedding,
    splitIntoChunks
} = require("./rag");

const router = express.Router();

// File upload configuration
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // 10 MB
    }
});

// Extract text from supported file types
async function extractText(file) {
    const name = file.originalname.toLowerCase();

    if (name.endsWith(".pdf")) {
        const result = await pdf(file.buffer);
        return result.text;
    }

    if (name.endsWith(".docx")) {
        const result = await mammoth.extractRawText({
            buffer: file.buffer
        });

        return result.value;
    }

    if (name.endsWith(".txt")) {
        return file.buffer.toString("utf8");
    }

    throw new Error("Only PDF, DOCX and TXT files are supported");
}

// UPLOAD STUDY NOTES
router.post(
    "/upload",
    auth,
    upload.single("file"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a file"
                });
            }

            const subjectId = req.body.subject_id
                ? Number(req.body.subject_id)
                : null;

            // Validate topic ID using the existing topics table
            if (subjectId !== null) {
                if (!Number.isInteger(subjectId) || subjectId <= 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid topic ID"
                    });
                }

                const [topics] = await db.execute(
                    "SELECT id FROM topics WHERE id = ?",
                    [subjectId]
                );

                if (!topics.length) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid topic ID"
                    });
                }
            }

            // Extract document text
            const text = await extractText(req.file);

            if (!text || !text.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "No readable text found in this file"
                });
            }

            // Save document information
            const [documentResult] = await db.execute(
                `INSERT INTO learning_documents
                (student_id, subject_id, file_name)
                VALUES (?, ?, ?)`,
                [
                    req.student.id,
                    subjectId,
                    req.file.originalname
                ]
            );

            const documentId = documentResult.insertId;

            // Split document into smaller chunks
            const chunks = splitIntoChunks(text);

            // Generate embeddings and save chunks
            for (const chunk of chunks) {
                const embedding = await createEmbedding(chunk);

                await db.execute(
                    `INSERT INTO document_chunks
                    (document_id, student_id, subject_id, chunk_text, embedding)
                    VALUES (?, ?, ?, ?, ?)`,
                    [
                        documentId,
                        req.student.id,
                        subjectId,
                        chunk,
                        JSON.stringify(embedding)
                    ]
                );
            }

            return res.status(201).json({
                success: true,
                message: "Notes uploaded and processed successfully",
                documentId,
                chunksCreated: chunks.length
            });

        } catch (error) {
            console.error("Document Upload Error:", error);

            return res.status(500).json({
                success: false,
                message: error.message || "Document processing failed"
            });
        }
    }
);

// GET STUDENT DOCUMENTS
router.get("/documents", auth, async (req, res) => {
    try {
        const [documents] = await db.execute(
            `SELECT id, file_name, subject_id, uploaded_at
             FROM learning_documents
             WHERE student_id = ?
             ORDER BY uploaded_at DESC`,
            [req.student.id]
        );

        return res.json({
            success: true,
            documents
        });

    } catch (error) {
        console.error("Fetch Documents Error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch documents"
        });
    }
});

module.exports = router;
