
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  RefreshCw,
  Plus,
  Upload,
  CheckCircle,
  MessageCircle,
} from "lucide-react";

import {
  getCurrentUser,
  getChatbots,
  createChatbot,
  getChatbotDocuments,
  uploadChatbotDocument,
  processChatbotDocument,
  logoutUser,
} from "../services/api";

export default function Dashboard() {
  const navigate = useNavigate();

  // Stores the authenticated user's information.
  const [user, setUser] = useState(null);

  // Tracks authentication loading.
  const [loading, setLoading] = useState(true);

  // Stores chatbots returned by the backend.
  const [chatbots, setChatbots] = useState([]);

  // Tracks chatbot loading and errors separately.
  const [chatbotsLoading, setChatbotsLoading] = useState(false);
  const [chatbotError, setChatbotError] = useState("");

  // Controls the responsive sidebar and active section.
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("Overview");

  // Controls the Create Chatbot form.
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Stores the new chatbot details.
  const [newChatbotName, setNewChatbotName] = useState("");
  const [newWelcomeMessage, setNewWelcomeMessage] = useState("");
  const [newSystemPrompt, setNewSystemPrompt] = useState("");

  // Tracks chatbot creation status.
  const [creatingChatbot, setCreatingChatbot] = useState(false);
  const [createChatbotError, setCreateChatbotError] = useState("");
  const [createChatbotSuccess, setCreateChatbotSuccess] = useState("");

  // Stores the chatbot selected for document management.
  const [selectedChatbotId, setSelectedChatbotId] = useState("");

  // Stores documents belonging to the selected chatbot.
  const [documents, setDocuments] = useState([]);

  // Tracks document loading, uploading and processing.
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [processingDocumentId, setProcessingDocumentId] = useState(null);

  // Stores the selected PDF and document messages.
  const [selectedFile, setSelectedFile] = useState(null);
  const [documentError, setDocumentError] = useState("");
  const [documentSuccess, setDocumentSuccess] = useState("");

  // Load the authenticated user's profile.
  useEffect(() => {
    async function loadUser() {
      const token = sessionStorage.getItem("authToken");

      // Redirect users who are not logged in.
      if (!token) {
        navigate("/login");
        return;
      }

      try {
        const userData = await getCurrentUser();
        setUser(userData);
      } catch (err) {
        logoutUser();
        navigate("/login");
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [navigate]);

  // Load chatbots after the authenticated user's profile is available.
  useEffect(() => {
    if (!user) return;

    async function loadChatbots() {
      try {
        setChatbotsLoading(true);
        setChatbotError("");

        const chatbotData = await getChatbots();

        setChatbots(Array.isArray(chatbotData) ? chatbotData : []);
      } catch (err) {
        setChatbotError(
          err.response?.data?.message ||
          err.response?.data?.title ||
          "Unable to load your chatbots. Please try again."
        );
      } finally {
        setChatbotsLoading(false);
      }
    }

    loadChatbots();
  }, [user]);

  // Load documents whenever the selected chatbot changes.
  useEffect(() => {
    if (!selectedChatbotId) {
      setDocuments([]);
      return;
    }

    async function loadDocuments() {
      try {
        setDocumentsLoading(true);
        setDocumentError("");
        setDocumentSuccess("");

        const documentData = await getChatbotDocuments(
          selectedChatbotId
        );

        setDocuments(
          Array.isArray(documentData) ? documentData : []
        );
      } catch (err) {
        setDocumentError(
          err.response?.data?.message ||
          err.response?.data?.title ||
          "Unable to load documents."
        );
      } finally {
        setDocumentsLoading(false);
      }
    }

    loadDocuments();
  }, [selectedChatbotId]);

  // Manually refresh the chatbot list.
  async function handleRefreshChatbots() {
    try {
      setChatbotsLoading(true);
      setChatbotError("");

      const chatbotData = await getChatbots();

      setChatbots(Array.isArray(chatbotData) ? chatbotData : []);
    } catch (err) {
      setChatbotError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        "Unable to load your chatbots. Please try again."
      );
    } finally {
      setChatbotsLoading(false);
    }
  }

  // Create a new chatbot for the authenticated business.
  async function handleCreateChatbot(event) {
    event.preventDefault();

    setCreateChatbotError("");
    setCreateChatbotSuccess("");

    if (!newChatbotName.trim()) {
      setCreateChatbotError("Please enter a chatbot name.");
      return;
    }

    try {
      setCreatingChatbot(true);

      await createChatbot({
        chatbotName: newChatbotName.trim(),
        welcomeMessage: newWelcomeMessage.trim(),
        systemPrompt: newSystemPrompt.trim(),
      });

      // Reload the chatbot list after successful creation.
      const chatbotData = await getChatbots();

      setChatbots(Array.isArray(chatbotData) ? chatbotData : []);

      // Reset the form.
      setNewChatbotName("");
      setNewWelcomeMessage("");
      setNewSystemPrompt("");

      setShowCreateForm(false);
      setCreateChatbotSuccess("Chatbot created successfully.");
    } catch (err) {
      setCreateChatbotError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        "Unable to create chatbot. Please try again."
      );
    } finally {
      setCreatingChatbot(false);
    }
  }

  // Cancel chatbot creation.
  function handleCancelCreate() {
    setShowCreateForm(false);
    setNewChatbotName("");
    setNewWelcomeMessage("");
    setNewSystemPrompt("");
    setCreateChatbotError("");
  }

  // Refresh documents for the selected chatbot.
  async function handleRefreshDocuments() {
    if (!selectedChatbotId) return;

    try {
      setDocumentsLoading(true);
      setDocumentError("");

      const documentData = await getChatbotDocuments(
        selectedChatbotId
      );

      setDocuments(
        Array.isArray(documentData) ? documentData : []
      );
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
        err.response?.data?.title ||
        "Unable to refresh documents."
      );
    } finally {
      setDocumentsLoading(false);
    }
  }

  // Validate and store the selected PDF.
  function handleFileSelection(event) {
    const file = event.target.files?.[0];

    setDocumentError("");
    setDocumentSuccess("");
    setSelectedFile(null);

    if (!file) return;

    // Only PDF files are accepted.
    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setDocumentError("Please select a valid PDF file.");
      event.target.value = "";
      return;
    }

    // The backend allows a maximum file size of 10 MB.
    if (file.size > 10 * 1024 * 1024) {
      setDocumentError("The PDF file must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  // Upload the selected PDF to the selected chatbot.
  async function handleUploadDocument(event) {
    event.preventDefault();

    if (!selectedChatbotId) {
      setDocumentError("Please select a chatbot first.");
      return;
    }

    if (!selectedFile) {
      setDocumentError("Please select a PDF file.");
      return;
    }

    try {
      setUploadingDocument(true);
      setDocumentError("");
      setDocumentSuccess("");

      // Upload the PDF to Azure Blob Storage through the API.
      await uploadChatbotDocument(
        selectedChatbotId,
        selectedFile
      );

      setSelectedFile(null);

      // Clear the file input after upload.
      const fileInput = document.getElementById("pdfUpload");
      if (fileInput) fileInput.value = "";

      // Reload the document list.
      const documentData = await getChatbotDocuments(
        selectedChatbotId
      );

      setDocuments(
        Array.isArray(documentData) ? documentData : []
      );

      setDocumentSuccess(
        "PDF uploaded successfully. Process the document to make its content searchable."
      );
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.response?.data?.title ||
        "Unable to upload PDF. Please try again."
      );
    } finally {
      setUploadingDocument(false);
    }
  }

  // Process an uploaded PDF and index its content.
  async function handleProcessDocument(document) {
    const documentId =
      document.documentId ||
      document.DocumentId ||
      document.id ||
      document.Id;

    if (!documentId) {
      setDocumentError(
        "The document ID was not returned by the server."
      );
      return;
    }

    try {
      setProcessingDocumentId(documentId);
      setDocumentError("");
      setDocumentSuccess("");

      const result = await processChatbotDocument(
        selectedChatbotId,
        documentId
      );

      setDocumentSuccess(
        result.message ||
        "Document processed and indexed successfully."
      );

      // Refresh the list after processing.
      const documentData = await getChatbotDocuments(
        selectedChatbotId
      );

      setDocuments(
        Array.isArray(documentData) ? documentData : []
      );
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.response?.data?.title ||
        "Unable to process this document."
      );
    } finally {
      setProcessingDocumentId(null);
    }
  }

  // Open the chat page for a particular chatbot.
  function handleOpenChat(chatbot) {
    if (!chatbot.isActive || !chatbot.publicId) {
      return;
    }

    navigate(`/chat/${chatbot.publicId}`);
  }

  // Clear authentication and return to the landing page.
  function handleLogout() {
    logoutUser();
    navigate("/");
  }

  // Sidebar navigation items.
  const navigationItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "My Chatbots", icon: Bot },
    { name: "Documents", icon: FileText },
    { name: "Usage", icon: BarChart3 },
    { name: "Settings", icon: Settings },
  ];

  // Display a loading screen while checking authentication.
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading your dashboard...</p>
      </div>
    );
  }

  // Find the selected chatbot for display.
  const selectedChatbot = chatbots.find(
    (chatbot) => chatbot.chatbotId === selectedChatbotId
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Sidebar logo */}
        <div className="h-20 px-6 flex items-center justify-between border-b border-slate-100">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <FileText size={22} />
            </div>

            <span className="font-bold text-lg text-slate-900">
              PDF AI Assistant
            </span>
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-500"
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        {/* Sidebar navigation */}
        <div className="p-4 flex-1">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-3">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActivePage(item.name);
                    setSidebarOpen(false);

                    // Select the first chatbot when opening Documents.
                    if (
                      item.name === "Documents" &&
                      !selectedChatbotId &&
                      chatbots.length > 0
                    ) {
                      setSelectedChatbotId(
                        chatbots[0].chatbotId
                      );
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                    activePage === item.name
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Logged-in user information and logout */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
              <User size={20} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {user?.fullName}
              </p>

              <p className="text-xs text-slate-500 truncate">
                {user?.email}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-600 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main dashboard content */}
      <main className="flex-1 min-w-0">

        {/* Top header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-600"
              aria-label="Open menu"
            >
              <Menu size={23} />
            </button>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {activePage}
              </h1>

              <p className="text-xs text-slate-500">
                Manage your AI chatbot workspace
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-sm text-slate-600">
            <User size={17} />
            {user?.fullName}
          </div>
        </header>

        {/* Main page content */}
        <div className="p-5 lg:p-8">

          {/* Overview section */}
          {activePage === "Overview" && (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900">
                  Welcome, {user?.fullName}!
                </h2>

                <p className="text-slate-500 mt-1">
                  Here's your chatbot workspace overview.
                </p>
              </div>

              {/* Dashboard summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <SummaryCard
                  title="My Chatbots"
                  value={chatbotsLoading ? "..." : chatbots.length}
                  icon={Bot}
                  description="Your chatbot workspace"
                />

                <SummaryCard
                  title="Documents"
                  value="—"
                  icon={FileText}
                  description="Uploaded PDF documents"
                />

                <SummaryCard
                  title="Total Questions"
                  value="—"
                  icon={BarChart3}
                  description="Chatbot usage"
                />

                <SummaryCard
                  title="Account Role"
                  value={user?.role || "User"}
                  icon={User}
                  description="Your account access"
                />
              </div>

              {/* Get started section */}
              <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-slate-900">
                  Get started
                </h3>

                <p className="text-sm text-slate-500 mt-2">
                  Manage your chatbots and upload PDF documents
                  to build your knowledge base.
                </p>

                <button
                  onClick={() => setActivePage("My Chatbots")}
                  className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium"
                >
                  View My Chatbots
                </button>
              </div>
            </>
          )}

          {/* My Chatbots section */}
          {activePage === "My Chatbots" && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    My Chatbots
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Create and manage the chatbots belonging to your business.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleRefreshChatbots}
                    disabled={chatbotsLoading || creatingChatbot}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={16}
                      className={chatbotsLoading ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>

                  <button
                    onClick={() => {
                      setShowCreateForm(!showCreateForm);
                      setCreateChatbotError("");
                      setCreateChatbotSuccess("");
                    }}
                    disabled={creatingChatbot}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    <Plus size={17} />
                    Create Chatbot
                  </button>
                </div>
              </div>

              {/* Chatbot creation success */}
              {createChatbotSuccess && (
                <div className="mb-5 bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-700">
                    {createChatbotSuccess}
                  </p>
                </div>
              )}

              {/* Create Chatbot form */}
              {showCreateForm && (
                <div className="mb-6 bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-5">
                    Create a New Chatbot
                  </h3>

                  <form onSubmit={handleCreateChatbot} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Chatbot Name *
                      </label>

                      <input
                        type="text"
                        value={newChatbotName}
                        onChange={(e) => setNewChatbotName(e.target.value)}
                        placeholder="Example: Customer Support Bot"
                        required
                        maxLength={100}
                        disabled={creatingChatbot}
                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Welcome Message
                      </label>

                      <textarea
                        value={newWelcomeMessage}
                        onChange={(e) => setNewWelcomeMessage(e.target.value)}
                        placeholder="Hello! How can I help you?"
                        rows={3}
                        disabled={creatingChatbot}
                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        System Prompt
                      </label>

                      <textarea
                        value={newSystemPrompt}
                        onChange={(e) => setNewSystemPrompt(e.target.value)}
                        placeholder="Describe how your chatbot should behave and respond to users."
                        rows={4}
                        disabled={creatingChatbot}
                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                      />
                    </div>

                    {createChatbotError && (
                      <p className="text-sm text-red-600">
                        {createChatbotError}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={creatingChatbot || !newChatbotName.trim()}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                      >
                        {creatingChatbot ? "Creating..." : "Create Chatbot"}
                      </button>

                      <button
                        type="button"
                        onClick={handleCancelCreate}
                        disabled={creatingChatbot}
                        className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Chatbot loading */}
              {chatbotsLoading && (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-slate-500">
                    Loading your chatbots...
                  </p>
                </div>
              )}

              {/* Chatbot API error */}
              {!chatbotsLoading && chatbotError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                  <p className="text-sm text-red-700">
                    {chatbotError}
                  </p>

                  <button
                    onClick={handleRefreshChatbots}
                    className="mt-3 text-sm font-medium text-red-700 underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {/* Empty chatbot list */}
              {!chatbotsLoading &&
                !chatbotError &&
                chatbots.length === 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                    <Bot size={36} className="mx-auto text-slate-300" />

                    <h3 className="mt-4 text-lg font-semibold text-slate-800">
                      No chatbots found
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      Create your first chatbot to get started.
                    </p>
                  </div>
                )}

              {/* Chatbot cards */}
              {!chatbotsLoading &&
                !chatbotError &&
                chatbots.length > 0 && (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {chatbots.map((chatbot) => (
                      <div
                        key={chatbot.chatbotId}
                        className="bg-white border border-slate-200 rounded-xl p-6"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="bg-blue-50 text-blue-600 p-3 rounded-lg">
                              <Bot size={23} />
                            </div>

                            <div className="min-w-0">
                              <h3 className="font-semibold text-slate-900 truncate">
                                {chatbot.chatbotName}
                              </h3>

                              <p className="text-xs text-slate-400 mt-1">
                                AI Chatbot
                              </p>
                            </div>
                          </div>

                          <span
                            className={`text-xs font-medium px-3 py-1 rounded-full ${
                              chatbot.isActive
                                ? "bg-green-50 text-green-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {chatbot.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <div className="mt-5">
                          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                            Welcome message
                          </p>

                          <p className="text-sm text-slate-600 mt-2">
                            {chatbot.welcomeMessage || "No welcome message set."}
                          </p>
                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-100">
                          <p className="text-xs text-slate-400">
                            Public ID
                          </p>

                          <p className="text-xs text-slate-600 mt-1 break-all font-mono">
                            {chatbot.publicId}
                          </p>
                        </div>

                        {/* Manage Documents button */}
                        <button
                          onClick={() => {
                            setSelectedChatbotId(chatbot.chatbotId);
                            setActivePage("Documents");
                            setDocumentError("");
                            setDocumentSuccess("");
                          }}
                          className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-2.5 rounded-lg text-sm font-medium"
                        >
                          <FileText size={17} />
                          Manage Documents
                        </button>

                        {/* Chat with this specific chatbot */}
                        <button
                          onClick={() => handleOpenChat(chatbot)}
                          disabled={!chatbot.isActive || !chatbot.publicId}
                          className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <MessageCircle size={17} />
                          Chat with Bot
                        </button>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* Documents section */}
          {activePage === "Documents" && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900">
                  Documents
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Upload PDF files and process them for your chatbot's knowledge base.
                </p>
              </div>

              {/* Select chatbot */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Select Chatbot
                </label>

                <select
                  value={selectedChatbotId}
                  onChange={(e) => {
                    setSelectedChatbotId(e.target.value);
                    setSelectedFile(null);
                    setDocumentError("");
                    setDocumentSuccess("");
                  }}
                  className="w-full sm:max-w-lg border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose a chatbot</option>

                  {chatbots.map((chatbot) => (
                    <option
                      key={chatbot.chatbotId}
                      value={chatbot.chatbotId}
                    >
                      {chatbot.chatbotName}
                    </option>
                  ))}
                </select>

                {selectedChatbot && (
                  <p className="text-xs text-slate-500 mt-2">
                    Managing documents for: {selectedChatbot.chatbotName}
                  </p>
                )}
              </div>

              {!selectedChatbotId ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <Bot size={36} className="mx-auto text-slate-300" />

                  <h3 className="mt-4 font-semibold text-slate-800">
                    Select a chatbot first
                  </h3>

                  <p className="text-sm text-slate-500 mt-2">
                    Choose one of your chatbots to manage its PDF documents.
                  </p>
                </div>
              ) : (
                <>
                  {/* Upload PDF form */}
                  <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="bg-blue-50 text-blue-600 p-3 rounded-lg">
                        <Upload size={22} />
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">
                          Upload PDF
                        </h3>

                        <p className="text-xs text-slate-500 mt-1">
                          Select a PDF file up to 10 MB.
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={handleUploadDocument}
                      className="space-y-4"
                    >
                      <input
                        id="pdfUpload"
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleFileSelection}
                        disabled={uploadingDocument}
                        className="block w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
                      />

                      {selectedFile && (
                        <p className="text-sm text-slate-600">
                          Selected: {selectedFile.name}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={!selectedFile || uploadingDocument}
                        className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                      >
                        {uploadingDocument ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload size={16} />
                            Upload PDF
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Document success message */}
                  {documentSuccess && (
                    <div className="mb-5 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-2">
                      <CheckCircle
                        size={18}
                        className="text-green-600 mt-0.5"
                      />

                      <p className="text-sm text-green-700">
                        {documentSuccess}
                      </p>
                    </div>
                  )}

                  {/* Document error message */}
                  {documentError && (
                    <div className="mb-5 bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-sm text-red-700">
                        {documentError}
                      </p>
                    </div>
                  )}

                  {/* Document list heading */}
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">
                      Uploaded Documents
                    </h3>

                    <button
                      onClick={handleRefreshDocuments}
                      disabled={documentsLoading}
                      className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <RefreshCw
                        size={15}
                        className={documentsLoading ? "animate-spin" : ""}
                      />
                      Refresh
                    </button>
                  </div>

                  {/* Document loading */}
                  {documentsLoading && (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-sm text-slate-500">
                        Loading documents...
                      </p>
                    </div>
                  )}

                  {/* Empty document list */}
                  {!documentsLoading &&
                    !documentError &&
                    documents.length === 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                        <FileText
                          size={36}
                          className="mx-auto text-slate-300"
                        />

                        <h3 className="mt-4 font-semibold text-slate-800">
                          No documents uploaded
                        </h3>

                        <p className="text-sm text-slate-500 mt-2">
                          Upload your first PDF to start building this chatbot's knowledge base.
                        </p>
                      </div>
                    )}

                  {/* Uploaded document cards */}
                  {!documentsLoading && documents.length > 0 && (
                    <div className="space-y-4">
                      {documents.map((document, index) => {
                        // Support common JSON property casing.
                        const documentId =
                          document.documentId ||
                          document.DocumentId ||
                          document.id ||
                          document.Id;

                        const fileName =
                          document.fileName ||
                          document.FileName ||
                          document.originalFileName ||
                          document.OriginalFileName ||
                          "Uploaded PDF";

                        const status =
                          document.status ||
                          document.Status ||
                          document.processingStatus ||
                          document.ProcessingStatus ||
                          "Uploaded";

                        return (
                          <div
                            key={documentId || index}
                            className="bg-white border border-slate-200 rounded-xl p-5"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="bg-red-50 text-red-600 p-3 rounded-lg">
                                  <FileText size={23} />
                                </div>

                                <div className="min-w-0">
                                  <h4 className="font-semibold text-slate-900 break-words">
                                    {fileName}
                                  </h4>

                                  <p className="text-xs text-slate-500 mt-1">
                                    Status: {status}
                                  </p>

                                  {documentId && (
                                    <p className="text-xs text-slate-400 mt-1 break-all">
                                      Document ID: {documentId}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <button
                                onClick={() =>
                                  handleProcessDocument(document)
                                }
                                disabled={
                                  !documentId ||
                                  processingDocumentId === documentId
                                }
                                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                              >
                                {processingDocumentId === documentId ? (
                                  <>
                                    <RefreshCw
                                      size={15}
                                      className="animate-spin"
                                    />
                                    Processing...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle size={15} />
                                    Process PDF
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Usage placeholder */}
          {activePage === "Usage" && (
            <PlaceholderSection
              title="Usage"
              description="Chatbot usage statistics will be connected in a later step."
            />
          )}

          {/* Settings placeholder */}
          {activePage === "Settings" && (
            <PlaceholderSection
              title="Settings"
              description="Account and workspace settings will be connected in a later step."
            />
          )}

        </div>
      </main>
    </div>
  );
}

// Reusable dashboard summary card.
function SummaryCard({ title, value, icon: Icon, description }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>

        <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
          <Icon size={20} />
        </div>
      </div>

      <h3 className="text-2xl font-bold text-slate-900 mt-4">
        {value}
      </h3>

      <p className="text-xs text-slate-400 mt-1">
        {description}
      </p>
    </div>
  );
}

// Reusable placeholder for sections not connected yet.
function PlaceholderSection({ title, description }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-8">
      <h2 className="text-xl font-semibold text-slate-900">
        {title}
      </h2>

      <p className="text-slate-500 mt-2">
        {description}
      </p>
    </div>
  );
}
