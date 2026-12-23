
/*
 * Azure PDF Chatbot - Embeddable Widget
 *
 * Customers can install this widget using:
 *
 * <script
 *   src="https://YOUR-CHATBOT-WEBSITE/chatbot.js"
 *   data-chatbot-id="CUSTOMER_PUBLIC_ID"
 *   async>
 * </script>
 *
 * No React, npm packages, or other dependencies are required.
 */

// --------------------------------------------------
// 1. Configuration
// --------------------------------------------------

// Read the script element that loaded this file.
const currentScript = document.currentScript;

// Get the chatbot's Public ID from the script tag.
const CHATBOT_PUBLIC_ID =
  currentScript?.getAttribute("data-chatbot-id");

// Production API URL.
const API_BASE_URL = "https://chat-test-axkv.onrender.com";

// Optional chatbot display name.
const CHATBOT_NAME =
  currentScript?.getAttribute("data-chatbot-name") ||
  "Assistant";

// Stop if the Public ID is missing.
if (!CHATBOT_PUBLIC_ID) {
  console.error(
    "Azure PDF Chatbot: Missing data-chatbot-id attribute."
  );
} else {
  initializeChatbot();
}

// --------------------------------------------------
// 2. Initialize the chatbot
// --------------------------------------------------

function initializeChatbot() {
  // Prevent the same script from creating multiple widgets.
  if (document.getElementById("azure-pdf-chatbot-widget")) {
    return;
  }

  // Create the main widget container.
  const container = document.createElement("div");

  container.id = "azure-pdf-chatbot-widget";

  // Attach Shadow DOM to prevent CSS conflicts
  // with the customer's website.
  const shadow = container.attachShadow({
    mode: "open",
  });

  // ------------------------------------------------
  // 3. Chatbot styles and HTML
  // ------------------------------------------------

  shadow.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
      }

      .chatbot-launcher {
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 2147483647;
        width: 62px;
        height: 62px;
        border: none;
        border-radius: 50%;
        background: #1d4ed8;
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 8px 24px rgba(0,0,0,0.2);
        transition: transform 0.2s, background 0.2s;
      }

      .chatbot-launcher:hover {
        transform: scale(1.08);
        background: #1e40af;
      }

      .chatbot-launcher svg {
        width: 29px;
        height: 29px;
      }

      .chatbot-window {
        position: fixed;
        right: 24px;
        bottom: 100px;
        z-index: 2147483647;
        width: 370px;
        height: 550px;
        max-width: calc(100vw - 32px);
        max-height: calc(100vh - 120px);
        display: none;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        background: white;
        box-shadow: 0 12px 40px rgba(0,0,0,0.2);
        font-family: Arial, sans-serif;
      }

      .chatbot-window.open {
        display: flex;
      }

      .chatbot-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px;
        background: #1e40af;
        color: white;
      }

      .chatbot-header-info {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .chatbot-avatar {
        width: 38px;
        height: 38px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: rgba(255,255,255,0.2);
      }

      .chatbot-title {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
      }

      .chatbot-subtitle {
        margin: 4px 0 0;
        font-size: 12px;
        color: #dbeafe;
      }

      .chatbot-close {
        border: none;
        border-radius: 8px;
        padding: 8px;
        background: transparent;
        color: white;
        font-size: 24px;
        cursor: pointer;
      }

      .chatbot-close:hover {
        background: rgba(255,255,255,0.2);
      }

      .chatbot-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        background: #f8fafc;
      }

      .chatbot-message {
        display: flex;
        gap: 8px;
        margin-bottom: 16px;
      }

      .chatbot-message.user {
        justify-content: flex-end;
      }

      .chatbot-message.assistant {
        justify-content: flex-start;
      }

      .message-avatar {
        width: 30px;
        height: 30px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: #dbeafe;
        color: #1d4ed8;
        font-size: 14px;
      }

      .message-content {
        max-width: 85%;
        padding: 11px 13px;
        border-radius: 14px;
        font-size: 13px;
        line-height: 1.6;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .assistant .message-content {
        border-bottom-left-radius: 4px;
        background: white;
        color: #334155;
        box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      }

      .user .message-content {
        border-bottom-right-radius: 4px;
        background: #1d4ed8;
        color: white;
      }

      .chatbot-loading {
        margin: 8px 0;
        color: #64748b;
        font-size: 13px;
      }

      .chatbot-form {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px;
        border-top: 1px solid #e2e8f0;
        background: white;
      }

      .chatbot-input {
        flex: 1;
        min-width: 0;
        padding: 12px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        outline: none;
        font-size: 13px;
        background: white;
        color: #0f172a;
      }

      .chatbot-input:focus {
        border-color: #3b82f6;
      }

      .chatbot-input:disabled {
        background: #f1f5f9;
      }

      .chatbot-send {
        width: 44px;
        height: 44px;
        flex-shrink: 0;
        border: none;
        border-radius: 10px;
        background: #1d4ed8;
        color: white;
        cursor: pointer;
        font-size: 19px;
      }

      .chatbot-send:disabled {
        background: #cbd5e1;
        cursor: not-allowed;
      }

      @media (max-width: 480px) {
        .chatbot-window {
          right: 16px;
          bottom: 90px;
          width: calc(100vw - 32px);
          height: min(550px, calc(100vh - 110px));
        }

        .chatbot-launcher {
          right: 16px;
          bottom: 16px;
        }
      }
    </style>

    <button
      type="button"
      class="chatbot-launcher"
      aria-label="Open chatbot"
      title="Chat with us"
    >
      <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8
          8.5 8.5 0 0 1-7.6 4.7
          8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7
          a8.4 8.4 0 0 1-.9-3.8
          8.5 8.5 0 0 1 4.7-7.6
          8.4 8.4 0 0 1 3.8-.9h.5
          a8.5 8.5 0 0 1 8 8v.5z"/>
      </svg>
    </button>

    <section class="chatbot-window" aria-label="Chatbot">
      <header class="chatbot-header">
        <div class="chatbot-header-info">
          <div class="chatbot-avatar">🤖</div>
          <div>
            <h3 class="chatbot-title"></h3>
            <p class="chatbot-subtitle">Ask me anything</p>
          </div>
        </div>

        <button
          type="button"
          class="chatbot-close"
          aria-label="Close chatbot"
        >×</button>
      </header>

      <div class="chatbot-messages" aria-live="polite"></div>

      <form class="chatbot-form">
        <input
          class="chatbot-input"
          type="text"
          placeholder="Ask your question..."
          autocomplete="off"
          aria-label="Your question"
        />

        <button
          type="submit"
          class="chatbot-send"
          aria-label="Send message"
        >➤</button>
      </form>
    </section>
  `;

  // Add the widget to the customer website.
  document.body.appendChild(container);

  // ------------------------------------------------
  // 4. Get widget elements
  // ------------------------------------------------

  const launcher = shadow.querySelector(".chatbot-launcher");
  const chatWindow = shadow.querySelector(".chatbot-window");
  const closeButton = shadow.querySelector(".chatbot-close");
  const messagesContainer = shadow.querySelector(".chatbot-messages");
  const chatForm = shadow.querySelector(".chatbot-form");
  const questionInput = shadow.querySelector(".chatbot-input");
  const sendButton = shadow.querySelector(".chatbot-send");
  const titleElement = shadow.querySelector(".chatbot-title");

  titleElement.textContent = CHATBOT_NAME;

  let isLoading = false;

  // ------------------------------------------------
  // 5. Open and close chatbot
  // ------------------------------------------------

  launcher.addEventListener("click", () => {
    chatWindow.classList.add("open");
    launcher.style.display = "none";

    questionInput.focus();

    // Display welcome message only once.
    if (messagesContainer.children.length === 0) {
      addMessage(
        "assistant",
        "Hello! How can I help you today?"
      );
    }
  });

  closeButton.addEventListener("click", () => {
    chatWindow.classList.remove("open");
    launcher.style.display = "flex";
  });

  // ------------------------------------------------
  // 6. Display messages
  // ------------------------------------------------

  function addMessage(role, content) {
    const message = document.createElement("div");

    message.className = `chatbot-message ${role}`;

    if (role === "assistant") {
      const avatar = document.createElement("div");

      avatar.className = "message-avatar";
      avatar.textContent = "🤖";

      message.appendChild(avatar);
    }

    const messageContent = document.createElement("div");

    messageContent.className = "message-content";

    // Use textContent to prevent HTML/script injection.
    messageContent.textContent = content;

    message.appendChild(messageContent);

    if (role === "user") {
      const avatar = document.createElement("div");

      avatar.className = "message-avatar";
      avatar.textContent = "👤";

      message.appendChild(avatar);
    }

    messagesContainer.appendChild(message);

    messagesContainer.scrollTop =
      messagesContainer.scrollHeight;
  }

  // ------------------------------------------------
  // 7. Loading indicator
  // ------------------------------------------------

  function showLoading() {
    const loading = document.createElement("div");

    loading.className = "chatbot-loading";
    loading.textContent = "Assistant is thinking...";

    messagesContainer.appendChild(loading);

    messagesContainer.scrollTop =
      messagesContainer.scrollHeight;

    return loading;
  }

  // ------------------------------------------------
  // 8. Send question to chatbot API
  // ------------------------------------------------

  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const question = questionInput.value.trim();

    if (!question || isLoading) {
      return;
    }

    addMessage("user", question);

    questionInput.value = "";
    isLoading = true;

    questionInput.disabled = true;
    sendButton.disabled = true;

    const loadingIndicator = showLoading();

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/chat/ask`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            publicId: CHATBOT_PUBLIC_ID,
            question: question,
          }),

          signal: AbortSignal.timeout(300000),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.message ||
          `Request failed with status ${response.status}`
        );
      }

      if (!data.answer) {
        throw new Error("The chatbot returned an empty response.");
      }

      addMessage("assistant", data.answer);

    } catch (error) {
      console.error("Chatbot API error:", error);

      addMessage(
        "assistant",
        `Sorry, ${error.message || "Unable to connect to the chatbot."}`
      );

    } finally {
      loadingIndicator.remove();

      isLoading = false;

      questionInput.disabled = false;
      sendButton.disabled = false;

      questionInput.focus();
    }
  });
}
