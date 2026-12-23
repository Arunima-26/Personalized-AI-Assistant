
import React, { useState, useEffect } from "react";
import API from "./api";
import "./App.css";

function App() {
  const [page, setPage] = useState("home");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [student, setStudent] = useState(null);
  // Study Materials states
const [selectedFile, setSelectedFile] = useState(null);
const [documents, setDocuments] = useState([]);
const [uploadLoading, setUploadLoading] = useState(false);
const [documentsLoading, setDocumentsLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    academic_level: "Class 10",
    course: "",
    learning_preference: "Simple explanations",
  });

  const [subject, setSubject] = useState("Science");
  const [question, setQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  // Quiz states
  const [quizTopic, setQuizTopic] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Quiz history states
  const [quizHistory, setQuizHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // Flashcard states
  const [flashcardTopic, setFlashcardTopic] = useState("");
  const [numberOfCards, setNumberOfCards] = useState(5);
  const [flashcards, setFlashcards] = useState([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardProgress, setCardProgress] = useState({});

  const subjects = [
    "Science",
    "Mathematics",
    "English",
    "Social Science",
    "Computer Science",
    "General Knowledge",
  ];

  // Fetch quiz history
  const fetchQuizHistory = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const token = localStorage.getItem("token");

      const response = await API.get("/quiz/history", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setQuizHistory(response.data.attempts || []);
    } catch (error) {
      console.error("Quiz history error:", error);
      setHistoryError(
        error.response?.data?.message ||
          "Unable to load quiz history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Load history when dashboard opens
  useEffect(() => {
    if (page === "dashboard" && student) {
      fetchQuizHistory();
    }
  }, [page, student]);

  const updateForm = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await API.post("/auth/register", form);
      setMessage(response.data.message);
      setPage("login");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await API.post("/auth/login", {
        email: form.email,
        password: form.password,
      });

      localStorage.setItem("token", response.data.token);
      setStudent(response.data.student);
      setPage("dashboard");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setStudent(null);
    setChatHistory([]);
    setQuizQuestions([]);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuizHistory([]);
    setHistoryError("");

    // Clear flashcard session
    setFlashcards([]);
    setCardProgress({});
    setCurrentCardIndex(0);
    setCardFlipped(false);

    setPage("home");
    setMessage("");
  };

// Upload study material
const uploadStudyMaterial = async (event) => {
  event.preventDefault();

  if (!selectedFile) {
    setMessage("Please select a PDF, DOCX or TXT file.");
    return;
  }

  setUploadLoading(true);
  setMessage("");

  try {
    const token = localStorage.getItem("token");
    const uploadData = new FormData();

    uploadData.append("file", selectedFile);

    const response = await API.post(
  "/knowledge/upload",
  uploadData,
  {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "multipart/form-data",
    },
  }
);

    setMessage(
      `${response.data.message}. ${response.data.chunksCreated} chunks created.`
    );

    setSelectedFile(null);

    // Reset file input
    event.target.reset();

    await fetchDocuments();
  } catch (error) {
    console.error("Study material upload error:", error);

    setMessage(
      error.response?.data?.message ||
        "Unable to upload study material."
    );
  } finally {
    setUploadLoading(false);
  }
};

// Fetch uploaded study materials
const fetchDocuments = async () => {
  setDocumentsLoading(true);

  try {
    const token = localStorage.getItem("token");

    const response = await API.get("/knowledge/documents", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    setDocuments(response.data.documents || []);
  } catch (error) {
    console.error("Fetch documents error:", error);

    setMessage(
      error.response?.data?.message ||
        "Unable to load uploaded documents."
    );
  } finally {
    setDocumentsLoading(false);
  }
};

  // AI Tutor
  const askAI = async (event) => {
    
    event.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    setChatHistory((previous) => [
      ...previous,
      { type: "user", text: userQuestion },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      const response = await API.post(
        "/chat/ask",
        {
          question: userQuestion,
          subject,
          academic_level: student.academic_level,
          learning_preference: student.learning_preference,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setChatHistory((previous) => [
        ...previous,
        {
          type: "ai",
          text: response.data.answer,
          notesUsed: response.data.notes_used,
        },
      ]);
    } catch (error) {
      setChatHistory((previous) => [
        ...previous,
        {
          type: "error",
          text:
            error.response?.data?.message ||
            "Unable to connect to the AI Tutor. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Generate quiz
  const generateQuiz = async (event) => {
    event.preventDefault();

    if (!quizTopic.trim()) {
      setMessage("Please enter a quiz topic.");
      return;
    }

    setLoading(true);
    setMessage("");
    setQuizQuestions([]);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);

    try {
      const response = await API.post("/quiz/generate", {
        subject,
        topic: quizTopic.trim(),
        academic_level: student.academic_level,
        numberOfQuestions: Number(numberOfQuestions),
      });

      setQuizQuestions(response.data.questions || []);

      if (!response.data.questions?.length) {
        setMessage("No questions were generated. Please try again.");
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Unable to generate quiz. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Select quiz answer
  const selectAnswer = (questionIndex, option) => {
    if (quizSubmitted) return;

    setSelectedAnswers((previous) => ({
      ...previous,
      [questionIndex]: option,
    }));
  };

  // Submit quiz and save performance
  const submitQuiz = async () => {
    let score = 0;

    quizQuestions.forEach((item, index) => {
      if (selectedAnswers[index] === item.correctAnswer) {
        score++;
      }
    });

    setQuizScore(score);
    setQuizSubmitted(true);

    try {
      const token = localStorage.getItem("token");

      await API.post(
        "/quiz/save-result",
        {
          subject: subject,
          topic: quizTopic.trim(),
          score: score,
          total_questions: quizQuestions.length,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMessage("Quiz result saved successfully!");
      await fetchQuizHistory();
    } catch (error) {
      console.error(
        "Quiz result saving error:",
        error.response?.data || error.message
      );

      setMessage(
        "Quiz completed, but the result could not be saved."
      );
    }
  };

  const resetQuiz = () => {
    setQuizQuestions([]);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    setQuizTopic("");
    setMessage("");
  };

  // Generate flashcards using Ollama
  const generateFlashcards = async (event) => {
    event.preventDefault();

    if (!flashcardTopic.trim()) {
      setMessage("Please enter a flashcard topic.");
      return;
    }

    setLoading(true);
    setMessage("");
    setFlashcards([]);
    setCurrentCardIndex(0);
    setCardFlipped(false);
    setCardProgress({});

    try {
      const response = await API.post("/flashcards/generate", {
        subject,
        topic: flashcardTopic.trim(),
        academic_level: student.academic_level,
        numberOfCards: Number(numberOfCards),
      });

      const generatedCards = response.data.flashcards || [];

      setFlashcards(generatedCards);

      if (generatedCards.length === 0) {
        setMessage("No flashcards generated. Please try again.");
      }
    } catch (error) {
      console.error("Flashcard generation error:", error);

      setMessage(
        error.response?.data?.message ||
          "Unable to generate flashcards. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Move to another flashcard
  const changeFlashcard = (direction) => {
    const nextIndex = currentCardIndex + direction;

    if (nextIndex < 0 || nextIndex >= flashcards.length) {
      return;
    }

    setCurrentCardIndex(nextIndex);
    setCardFlipped(false);
  };

  // Mark flashcard as known or needing practice
  const markFlashcard = (status) => {
    setCardProgress((previous) => ({
      ...previous,
      [currentCardIndex]: status,
    }));

    if (currentCardIndex < flashcards.length - 1) {
      setCurrentCardIndex((previous) => previous + 1);
      setCardFlipped(false);
    }
  };

  // Reset flashcards
  const resetFlashcards = () => {
    setFlashcards([]);
    setCurrentCardIndex(0);
    setCardFlipped(false);
    setCardProgress({});
    setFlashcardTopic("");
    setMessage("");
  };

  // Flashcard progress calculations
  const knownCards = Object.values(cardProgress).filter(
    (status) => status === "known"
  ).length;

  const practiceCards = Object.values(cardProgress).filter(
    (status) => status === "practice"
  ).length;

  const reviewedCards = knownCards + practiceCards;

  // Dashboard calculations
  const totalQuizzes = quizHistory.length;

  const averagePercentage =
    totalQuizzes > 0
      ? (
          quizHistory.reduce(
            (total, attempt) =>
              total + Number(attempt.percentage),
            0
          ) / totalQuizzes
        ).toFixed(2)
      : "0.00";

  const latestAttempt =
    totalQuizzes > 0 ? quizHistory[0] : null;

  return (
    <div>
      <nav className="navbar">
        <h2 onClick={() => setPage(student ? "dashboard" : "home")}>
          LearnPath
        </h2>

        <div>
          {student ? (
            <>
              <button onClick={() => setPage("dashboard")}>
                Dashboard
              </button>

              <button onClick={() => setPage("tutor")}>
                AI Tutor
              </button>

              <button onClick={() => setPage("quiz")}>
                Quiz
              </button>

              <button onClick={() => setPage("flashcards")}>
                Flashcards
              </button>
<button onClick={() => {
  setPage("materials");
  setMessage("");
  fetchDocuments();
}}>
  Study Materials
</button>
              <button onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <button onClick={() => setPage("login")}>
                Login
              </button>

              <button
                className="register-button"
                onClick={() => setPage("register")}
              >
                Register
              </button>
            </>
          )}

{/* STUDY MATERIALS PAGE */}
{page === "materials" && student && (
  <section className="section">
    <h1>Study Materials</h1>

    <p className="subtitle">
      Upload your notes and let LearnPath use them
      to answer your study questions.
    </p>

    <form
      className="form"
      onSubmit={uploadStudyMaterial}
    >
      <h2>Upload Your Notes</h2>

      <label htmlFor="studyFile">
        Select PDF, DOCX or TXT file
      </label>

      <input
        id="studyFile"
        type="file"
        accept=".pdf,.docx,.txt"
        onChange={(event) => {
          setSelectedFile(event.target.files[0] || null);
          setMessage("");
        }}
        required
      />

      {selectedFile && (
        <p>
          Selected file: {selectedFile.name}
        </p>
      )}

      <p className="subtitle">
        Maximum file size: 10 MB
      </p>

      <button
        type="submit"
        className="main-button"
        disabled={uploadLoading || !selectedFile}
      >
        {uploadLoading ? "Uploading Notes..." : "Upload Notes"}
      </button>

      {message && <p className="message">{message}</p>}
    </form>

    <div className="dashboard-content">
      <h2>Your Uploaded Documents</h2>

      <button
        className="main-button"
        onClick={fetchDocuments}
        disabled={documentsLoading}
      >
        {documentsLoading ? "Loading..." : "Refresh Documents"}
      </button>

      {documentsLoading ? (
        <p>Loading your documents...</p>
      ) : documents.length === 0 ? (
        <p>
          No study materials uploaded yet.
          Upload your first PDF to get started!
        </p>
      ) : (
        documents.map((document) => (
          <div className="quiz-question" key={document.id}>
            <h3>{document.file_name}</h3>

            <p>
              <strong>Document ID:</strong> {document.id}
            </p>

            <p>
              <strong>Uploaded:</strong>{" "}
              {document.uploaded_at
                ? new Date(document.uploaded_at).toLocaleString()
                : "Date unavailable"}
            </p>
          </div>
        ))
      )}
    </div>

    <button
      className="main-button second-button"
      onClick={() => {
        setPage("tutor");
        setMessage("");
      }}
    >
      Go to AI Tutor
    </button>
  </section>
)}

        </div>
      </nav>

      {/* HOME PAGE */}
      {page === "home" && (
        <section className="home">
          <h1>Learn Smarter with LearnPath</h1>

          <p>
            Your personalized AI learning assistant.
            Learn at your own pace with AI-powered explanations,
            quizzes and study materials.
          </p>

          <p>Learning support for Classes 1 to 10.</p>

          <button
            className="main-button"
            onClick={() => setPage("register")}
          >
            Get Started
          </button>

          <button
            className="main-button second-button"
            onClick={() => setPage("login")}
          >
            Login
          </button>
        </section>
      )}

      {/* REGISTRATION PAGE */}
      {page === "register" && (
        <section className="section">
          <form className="form" onSubmit={handleRegister}>
            <h1>Create Account</h1>

            <p className="subtitle">
              Join LearnPath and start learning.
            </p>

            <input
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={updateForm}
              required
            />

            <input
              name="email"
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={updateForm}
              required
            />

            <input
              name="password"
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={updateForm}
              required
              minLength={6}
            />

            <select
              name="academic_level"
              value={form.academic_level}
              onChange={updateForm}
              required
            >
              {Array.from({ length: 10 }, (_, index) => (
                <option key={index} value={`Class ${index + 1}`}>
                  Class {index + 1}
                </option>
              ))}
            </select>

            <input
              name="course"
              placeholder="Course or Subjects"
              value={form.course}
              onChange={updateForm}
            />

            <select
              name="learning_preference"
              value={form.learning_preference}
              onChange={updateForm}
            >
              <option>Simple explanations</option>
              <option>Visual learning</option>
              <option>Examples and practice</option>
              <option>Detailed explanations</option>
            </select>

            <button className="main-button" disabled={loading}>
              {loading ? "Creating Account..." : "Register"}
            </button>

            {message && <p className="message">{message}</p>}

            <p>
              Already registered?{" "}
              <button
                type="button"
                onClick={() => {
                  setPage("login");
                  setMessage("");
                }}
              >
                Login
              </button>
            </p>
          </form>
        </section>
      )}

      {/* LOGIN PAGE */}
      {page === "login" && (
        <section className="section">
          <form className="form" onSubmit={handleLogin}>
            <h1>Welcome Back!</h1>

            <p className="subtitle">
              Login to continue learning.
            </p>

            <input
              name="email"
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={updateForm}
              required
            />

            <input
              name="password"
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={updateForm}
              required
            />

            <button className="main-button" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>

            {message && <p className="message">{message}</p>}

            <p>
              New to LearnPath?{" "}
              <button
                type="button"
                onClick={() => {
                  setPage("register");
                  setMessage("");
                }}
              >
                Create Account
              </button>
            </p>
          </form>
        </section>
      )}

      {/* DASHBOARD PAGE */}
      {page === "dashboard" && student && (
        <section className="section">
          <h1>Welcome, {student.name}!</h1>

          <p className="subtitle">
            Your personalized learning dashboard.
          </p>

          <div className="dashboard">
            <div>
              <h3>Your Class</h3>
              <p className="dashboard-text">
                {student.academic_level}
              </p>
            </div>

            <div>
              <h3>Course</h3>
              <p className="dashboard-text">
                {student.course || "Not selected"}
              </p>
            </div>

            <div>
              <h3>Learning Style</h3>
              <p className="dashboard-text">
                {student.learning_preference}
              </p>
            </div>
          </div>

          <div className="dashboard-content">
            <h2>Start Learning</h2>

            <p>
              Ask questions and learn with your personalized AI tutor.
            </p>

            <button
              className="main-button"
              onClick={() => setPage("tutor")}
            >
              Open AI Tutor
            </button>

            <button
              className="main-button second-button"
              onClick={() => setPage("quiz")}
            >
              Take a Quiz
            </button>

            <button
              className="main-button second-button"
              onClick={() => setPage("flashcards")}
            >
              Study Flashcards
            </button>
          </div>

          {/* Quiz Performance Summary */}
          <div className="dashboard-content">
            <h2>Your Quiz Performance</h2>

            {historyLoading ? (
              <p>Loading your quiz history...</p>
            ) : historyError ? (
              <>
                <p className="message">{historyError}</p>

                <button
                  className="main-button"
                  onClick={fetchQuizHistory}
                >
                  Try Again
                </button>
              </>
            ) : (
              <>
                <div className="dashboard">
                  <div>
                    <h3>Total Quizzes</h3>
                    <p className="dashboard-text">
                      {totalQuizzes}
                    </p>
                  </div>

                  <div>
                    <h3>Average Score</h3>
                    <p className="dashboard-text">
                      {averagePercentage}%
                    </p>
                  </div>

                  <div>
                    <h3>Latest Score</h3>
                    <p className="dashboard-text">
                      {latestAttempt
                        ? `${latestAttempt.score}/${latestAttempt.total_questions} (${latestAttempt.percentage}%)`
                        : "No attempts yet"}
                    </p>
                  </div>
                </div>

                <h3>Previous Quiz Attempts</h3>

                {quizHistory.length === 0 ? (
                  <p>
                    You haven't attempted any quizzes yet.
                    Take your first quiz to see your progress here!
                  </p>
                ) : (
                  <div className="quiz-history">
                    {quizHistory.map((attempt) => (
                      <div
                        className="quiz-question"
                        key={attempt.id}
                      >
                        <h3>{attempt.topic}</h3>

                        <p>
                          <strong>Subject:</strong>{" "}
                          {attempt.subject}
                        </p>

                        <p>
                          <strong>Score:</strong>{" "}
                          {attempt.score}/{attempt.total_questions}
                        </p>

                        <p>
                          <strong>Percentage:</strong>{" "}
                          {Number(attempt.percentage).toFixed(2)}%
                        </p>

                        <p>
                          <strong>Date:</strong>{" "}
                          {new Date(
                            attempt.attempted_at
                          ).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  className="main-button"
                  onClick={fetchQuizHistory}
                  disabled={historyLoading}
                >
                  Refresh Quiz History
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* AI TUTOR PAGE */}
      {page === "tutor" && student && (
        <section className="section">
          <h1>AI Tutor</h1>

          <p className="subtitle">
            Hello {student.name}! Ask me anything about your studies.
          </p>

          <div className="ai-subject">
            <label htmlFor="subject">Select Subject</label>

            <select
              id="subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            >
              {subjects.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="chat">
            <div className="chat-area">
              {chatHistory.length === 0 && (
                <div className="chat-start">
                  <h3>Welcome to your AI Tutor!</h3>

                  <p>
                    Ask a question to get a personalized explanation.
                  </p>

                  <p>Your class: {student.academic_level}</p>

                  <p>
                    Your learning style: {student.learning_preference}
                  </p>
                </div>
              )}

              {chatHistory.map((item, index) => (
                <div
                  key={index}
                  className={
                    item.type === "user" ? "user-chat" : "ai-chat"
                  }
                >
                  <strong>
                    {item.type === "user"
                      ? "You"
                      : item.type === "error"
                      ? "Error"
                      : "LearnPath AI"}
                    :
                  </strong>

                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {item.text}
                  </p>

                  {item.type === "ai" && (
                    <small>
                      {item.notesUsed
                        ? "✓ Answer used your uploaded notes"
                        : "General knowledge used; no relevant uploaded notes found"}
                    </small>
                  )}
                </div>
              ))}

              {loading && (
                <div className="ai-chat">
                  LearnPath AI is thinking...
                </div>
              )}
            </div>

            <form className="chat-input" onSubmit={askAI}>
              <input
                type="text"
                placeholder="Ask your learning question..."
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                disabled={loading}
              />

              <button
                type="submit"
                disabled={loading || !question.trim()}
              >
                {loading ? "Thinking..." : "Send"}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* QUIZ PAGE */}
      {page === "quiz" && student && (
        <section className="section">
          <h1>AI Quiz Generator</h1>

          <p className="subtitle">
            Practice your knowledge with a personalized AI quiz.
          </p>

          {quizQuestions.length === 0 && (
            <form className="form" onSubmit={generateQuiz}>
              <label htmlFor="quizSubject">
                Select Subject
              </label>

              <select
                id="quizSubject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              >
                {subjects.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <label htmlFor="quizTopic">Enter Topic</label>

              <input
                id="quizTopic"
                type="text"
                placeholder="Example: Photosynthesis"
                value={quizTopic}
                onChange={(event) => setQuizTopic(event.target.value)}
                required
              />

              <label htmlFor="questionCount">
                Number of Questions
              </label>

              <select
                id="questionCount"
                value={numberOfQuestions}
                onChange={(event) =>
                  setNumberOfQuestions(event.target.value)
                }
              >
                {[5, 6, 7, 8, 9, 10].map((number) => (
                  <option key={number} value={number}>
                    {number} Questions
                  </option>
                ))}
              </select>

              <p className="subtitle">
                Your academic level: {student.academic_level}
              </p>

              <button
                type="submit"
                className="main-button"
                disabled={loading}
              >
                {loading ? "Generating Quiz..." : "Generate Quiz"}
              </button>

              {message && (
                <p className="message">{message}</p>
              )}
            </form>
          )}

          {quizQuestions.length > 0 && (
            <div className="quiz-container">
              {quizSubmitted && (
                <div className="quiz-result">
                  <h2>Quiz Completed!</h2>

                  <h1>
                    {quizScore} / {quizQuestions.length}
                  </h1>

                  <p>
                    You scored{" "}
                    {Math.round(
                      (quizScore / quizQuestions.length) * 100
                    )}
                    %
                  </p>
                </div>
              )}

              {quizQuestions.map((item, index) => (
                <div className="quiz-question" key={index}>
                  <h3>
                    Question {index + 1}: {item.question}
                  </h3>

                  {["A", "B", "C", "D"].map((option) => {
                    const isSelected =
                      selectedAnswers[index] === option;

                    const isCorrect =
                      item.correctAnswer === option;

                    let optionClass = "quiz-option";

                    if (quizSubmitted && isCorrect) {
                      optionClass += " correct-option";
                    } else if (
                      quizSubmitted &&
                      isSelected &&
                      !isCorrect
                    ) {
                      optionClass += " wrong-option";
                    } else if (isSelected) {
                      optionClass += " selected-option";
                    }

                    return (
                      <button
                        type="button"
                        key={option}
                        className={optionClass}
                        onClick={() => selectAnswer(index, option)}
                        disabled={quizSubmitted}
                      >
                        {option}. {item.options[option]}
                      </button>
                    );
                  })}

                  {quizSubmitted && (
                    <div className="quiz-explanation">
                      <p>
                        <strong>Correct answer:</strong>{" "}
                        {item.correctAnswer}
                      </p>

                      <p>
                        <strong>Explanation:</strong>{" "}
                        {item.explanation}
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {!quizSubmitted ? (
                <button
                  className="main-button"
                  onClick={submitQuiz}
                  disabled={
                    Object.keys(selectedAnswers).length !==
                    quizQuestions.length
                  }
                >
                  Submit Quiz
                </button>
              ) : (
                <button
                  className="main-button"
                  onClick={resetQuiz}
                >
                  Generate Another Quiz
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* FLASHCARDS PAGE */}
      {page === "flashcards" && student && (
        <section className="section">
          <h1>AI Flashcards</h1>

          <p className="subtitle">
            Learn and remember important concepts with AI-generated flashcards.
          </p>

          {flashcards.length === 0 ? (
            <form className="form" onSubmit={generateFlashcards}>
              <h2>Create Your Flashcards</h2>

              <label htmlFor="flashcardSubject">
                Select Subject
              </label>

              <select
                id="flashcardSubject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              >
                {subjects.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <label htmlFor="flashcardTopic">
                Enter Topic
              </label>

              <input
                id="flashcardTopic"
                type="text"
                placeholder="Example: Photosynthesis"
                value={flashcardTopic}
                onChange={(event) =>
                  setFlashcardTopic(event.target.value)
                }
                required
              />

              <label htmlFor="numberOfCards">
                Number of Flashcards
              </label>

              <select
                id="numberOfCards"
                value={numberOfCards}
                onChange={(event) =>
                  setNumberOfCards(event.target.value)
                }
              >
                {[5, 10, 15, 20].map((number) => (
                  <option key={number} value={number}>
                    {number} Flashcards
                  </option>
                ))}
              </select>

              <p className="subtitle">
                Your academic level: {student.academic_level}
              </p>

              <button
                type="submit"
                className="main-button"
                disabled={loading}
              >
                {loading
                  ? "Generating Flashcards..."
                  : "Generate Flashcards"}
              </button>

              {message && (
                <p className="message">{message}</p>
              )}
            </form>
          ) : (
            <div className="flashcard-study">
              <div className="flashcard-progress">
                <p>
                  Card {currentCardIndex + 1} of {flashcards.length}
                </p>

                <p>
                  Reviewed: {reviewedCards}/{flashcards.length}
                </p>

                <p>Know: {knownCards}</p>
                <p>Need Practice: {practiceCards}</p>
              </div>

              <div
                className={`flashcard ${cardFlipped ? "flipped" : ""}`}
                onClick={() => setCardFlipped(!cardFlipped)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setCardFlipped(!cardFlipped);
                  }
                }}
              >
                <p className="flashcard-label">
                  {cardFlipped ? "ANSWER" : "QUESTION"}
                </p>

                <h2>
                  {cardFlipped
                    ? flashcards[currentCardIndex].answer
                    : flashcards[currentCardIndex].question}
                </h2>

                <p className="flashcard-hint">
                  Click the card to{" "}
                  {cardFlipped ? "see the question" : "reveal the answer"}
                </p>
              </div>

              {cardProgress[currentCardIndex] && (
                <p className="flashcard-status">
                  Current card marked:{" "}
                  {cardProgress[currentCardIndex] === "known"
                    ? "Know"
                    : "Need Practice"}
                </p>
              )}

              <div className="flashcard-actions">
                <button
                  type="button"
                  className="main-button"
                  onClick={() => markFlashcard("known")}
                  disabled={!cardFlipped}
                >
                  Know
                </button>

                <button
                  type="button"
                  className="main-button second-button"
                  onClick={() => markFlashcard("practice")}
                  disabled={!cardFlipped}
                >
                  Need Practice
                </button>
              </div>

              <div className="flashcard-navigation">
                <button
                  type="button"
                  onClick={() => changeFlashcard(-1)}
                  disabled={currentCardIndex === 0}
                >
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => changeFlashcard(1)}
                  disabled={
                    currentCardIndex === flashcards.length - 1
                  }
                >
                  Next
                </button>
              </div>

              {currentCardIndex === flashcards.length - 1 && (
                <p className="subtitle">
                  You have reached the last flashcard!
                </p>
              )}

              <button
                type="button"
                className="main-button"
                onClick={resetFlashcards}
              >
                Generate New Flashcards
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default App;
