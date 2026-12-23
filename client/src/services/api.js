
import axios from "axios";

// Connect to the ASP.NET Core Web API.
const api = axios.create({
  // Use Render API in production.
  // Use local .NET API during development.
  baseURL: import.meta.env.PROD
    ? "https://chat-test-axkv.onrender.com"
    : "http://localhost:5193",

  timeout: 300000,
});

// Get the default chatbot PublicId from environment variables.
const chatbotPublicId = import.meta.env.VITE_CHATBOT_PUBLIC_ID;

// Automatically attach the saved JWT to protected API requests.
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("authToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Register a new business account.
export async function registerBusiness(data) {
  const response = await api.post("/api/auth/register", data);
  return response.data;
}

// Log in an existing user.
export async function loginUser(data) {
  const response = await api.post("/api/auth/login", data);

  sessionStorage.setItem("authToken", response.data.token);
  sessionStorage.setItem("authUser", JSON.stringify(response.data));

  return response.data;
}

// Get the currently authenticated user's information.
export async function getCurrentUser() {
  const response = await api.get("/api/auth/me");
  return response.data;
}

// Get all chatbots belonging to the logged-in business.
export async function getChatbots() {
  const response = await api.get("/api/chatbots");
  return response.data;
}

// Create a new chatbot for the logged-in business.
export async function createChatbot(data) {
  const response = await api.post("/api/chatbots", data);
  return response.data;
}

// Permanently delete a chatbot and its associated resources.
export async function deleteChatbot(chatbotId) {
  const response = await api.delete(
    `/api/chatbots/${chatbotId}`
  );

  return response.data;
}

// Get all PDF documents belonging to a specific chatbot.
export async function getChatbotDocuments(chatbotId) {
  const response = await api.get(
    `/api/chatbots/${chatbotId}/documents`
  );
  return response.data;
}

// Upload a PDF document for a specific chatbot.
export async function uploadChatbotDocument(chatbotId, file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    `/api/chatbots/${chatbotId}/documents`,
    formData
  );
  return response.data;
}

// Process an uploaded PDF and index its content in Azure AI Search.
export async function processChatbotDocument(chatbotId, documentId) {
  const response = await api.post(
    `/api/chatbots/${chatbotId}/documents/${documentId}/process`
  );
  return response.data;
}

// Delete a PDF and its indexed content for a specific chatbot.
export async function deleteChatbotDocument(chatbotId, documentId) {
  const response = await api.delete(
    `/api/chatbots/${chatbotId}/documents/${documentId}`
  );

  return response.data;
}

// Log out the current user.
export function logoutUser() {
  sessionStorage.removeItem("authToken");
  sessionStorage.removeItem("authUser");
}

// Existing PDF upload function retained for the original chatbot flow.
export async function uploadPdf() {
  throw new Error(
    "PDF uploads are disabled. The chatbot uses the pre-indexed PDF."
  );
}

// Send a question to a selected chatbot using its PublicId.
export async function askQuestion(question, publicId) {
  const selectedPublicId = publicId || chatbotPublicId;

  if (!selectedPublicId) {
    throw new Error("Chatbot PublicId is not configured.");
  }

  const response = await api.post("/api/chat/ask", {
    publicId: selectedPublicId,
    question: question,
  });

  return response.data;
}

// Export the configured Axios instance.
export default api;
