
import axios from "axios";

// Connect to the ASP.NET Core Web API.
const api = axios.create({
  // Use the same domain in production.
  // Use the local .NET API during development.
  baseURL: import.meta.env.PROD
    ? ""
    : "http://localhost:5193",

  timeout: 300000,
});

// Get the default chatbot PublicId from environment variables.
// This keeps the original /chat page working.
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

  // Save the JWT for authenticated API requests.
  sessionStorage.setItem("authToken", response.data.token);

  // Save the logged-in user's information.
  sessionStorage.setItem(
    "authUser",
    JSON.stringify(response.data)
  );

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

// Get all PDF documents belonging to a specific chatbot.
export async function getChatbotDocuments(chatbotId) {
  const response = await api.get(
    `/api/chatbots/${chatbotId}/documents`
  );

  return response.data;
}

// Upload a PDF document for a specific chatbot.
export async function uploadChatbotDocument(chatbotId, file) {
  // FormData sends the PDF as multipart/form-data.
  const formData = new FormData();

  // The backend expects the uploaded file under the name "file".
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
  // Use the selected chatbot's PublicId.
  // If no PublicId is supplied, use the original default chatbot.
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
