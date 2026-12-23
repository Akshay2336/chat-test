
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
  Trash2,
  Globe,
  Copy,
} from "lucide-react";

import {
  getCurrentUser,
  getChatbots,
  createChatbot,
  deleteChatbot,
  getChatbotDocuments,
  uploadChatbotDocument,
  processChatbotDocument,
  deleteChatbotDocument,
  logoutUser,
} from "../services/api";

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [chatbots, setChatbots] = useState([]);
  const [chatbotsLoading, setChatbotsLoading] = useState(false);
  const [chatbotError, setChatbotError] = useState("");

  // Tracks which chatbot is currently being deleted.
  const [deletingChatbotId, setDeletingChatbotId] = useState(null);
  const [copiedChatbotId, setCopiedChatbotId] = useState(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("Overview");

  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newChatbotName, setNewChatbotName] = useState("");
  const [newWebsiteDomain, setNewWebsiteDomain] = useState("");
  const [newWelcomeMessage, setNewWelcomeMessage] = useState("");
  const [newSystemPrompt, setNewSystemPrompt] = useState("");

  const [creatingChatbot, setCreatingChatbot] = useState(false);
  const [createChatbotError, setCreateChatbotError] = useState("");
  const [createChatbotSuccess, setCreateChatbotSuccess] = useState("");

  const [selectedChatbotId, setSelectedChatbotId] = useState("");
  const [documents, setDocuments] = useState([]);

  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [processingDocumentId, setProcessingDocumentId] = useState(null);

  // Tracks which document is currently being deleted.
  const [deletingDocumentId, setDeletingDocumentId] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [documentError, setDocumentError] = useState("");
  const [documentSuccess, setDocumentSuccess] = useState("");

  // Load the authenticated user's profile.
  useEffect(() => {
    async function loadUser() {
      const token = sessionStorage.getItem("authToken");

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

  // Load chatbots after the user's profile is available.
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

  // Create a new chatbot and automatically register its website domain.
  async function handleCreateChatbot(event) {
    event.preventDefault();

    setCreateChatbotError("");
    setCreateChatbotSuccess("");

    if (!newChatbotName.trim()) {
      setCreateChatbotError("Please enter a chatbot name.");
      return;
    }

    if (!newWebsiteDomain.trim()) {
      setCreateChatbotError("Please enter your website domain.");
      return;
    }

    try {
      setCreatingChatbot(true);

      // Send chatbot details and website domain to the backend.
      await createChatbot({
        chatbotName: newChatbotName.trim(),
        websiteDomain: newWebsiteDomain.trim(),
        welcomeMessage: newWelcomeMessage.trim(),
        systemPrompt: newSystemPrompt.trim(),
      });

      // Refresh the chatbot list after successful creation.
      const chatbotData = await getChatbots();

      setChatbots(Array.isArray(chatbotData) ? chatbotData : []);

      // Reset the creation form.
      setNewChatbotName("");
      setNewWebsiteDomain("");
      setNewWelcomeMessage("");
      setNewSystemPrompt("");

      setShowCreateForm(false);

      setCreateChatbotSuccess(
        "Chatbot created successfully. Your website domain has been registered automatically."
      );
    } catch (err) {
      setCreateChatbotError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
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
    setNewWebsiteDomain("");
    setNewWelcomeMessage("");
    setNewSystemPrompt("");
    setCreateChatbotError("");
  }

  // Permanently delete a chatbot and its associated resources.
  async function handleDeleteChatbot(chatbot) {
    const chatbotId = chatbot.chatbotId;
    const chatbotName = chatbot.chatbotName || "this chatbot";

    if (!chatbotId) {
      setChatbotError("Chatbot ID was not returned by the server.");
      return;
    }

    // Ask for confirmation before permanent deletion.
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${chatbotName}"?\n\n` +
      "This will permanently delete the chatbot, its PDF files, " +
      "indexed content, domains and usage records. This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeletingChatbotId(chatbotId);
      setChatbotError("");
      setCreateChatbotSuccess("");
      setDocumentError("");
      setDocumentSuccess("");

      // Call the authenticated backend DELETE endpoint.
      const result = await deleteChatbot(chatbotId);

      // Remove the deleted chatbot from the dashboard.
      setChatbots((previousChatbots) =>
        previousChatbots.filter(
          (item) => item.chatbotId !== chatbotId
        )
      );

      // Clear documents if the deleted chatbot was selected.
      if (selectedChatbotId === chatbotId) {
        setSelectedChatbotId("");
        setDocuments([]);
        setSelectedFile(null);
        setDocumentError("");
        setDocumentSuccess("");
      }

      // Display the backend success message.
      setCreateChatbotSuccess(
        result.message || "Chatbot deleted successfully."
      );
    } catch (err) {
      setChatbotError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.response?.data?.title ||
        "Unable to delete chatbot. Please try again."
      );
    } finally {
      setDeletingChatbotId(null);
    }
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

  // Delete a PDF and its indexed content.
  async function handleDeleteDocument(document) {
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
      "this PDF";

    if (!documentId) {
      setDocumentError("The document ID was not returned by the server.");
      return;
    }

    // Do not allow deletion while this PDF is being processed.
    if (
      document.processingStatus === "Processing" ||
      document.ProcessingStatus === "Processing" ||
      processingDocumentId === documentId
    ) {
      setDocumentError(
        "This PDF is currently being processed. Try deleting it later."
      );
      return;
    }

    // Ask for confirmation before permanently deleting the PDF.
    const confirmed = window.confirm(
      `Are you sure you want to delete "${fileName}"?\n\nThis will permanently delete the original PDF and its indexed content.`
    );

    if (!confirmed) return;

    try {
      setDeletingDocumentId(documentId);
      setDocumentError("");
      setDocumentSuccess("");

      // Call the authenticated backend delete endpoint.
      const result = await deleteChatbotDocument(
        selectedChatbotId,
        documentId
      );

      // Reload the document list after successful deletion.
      const documentData = await getChatbotDocuments(
        selectedChatbotId
      );

      setDocuments(
        Array.isArray(documentData) ? documentData : []
      );

      setDocumentSuccess(
        result.message || "PDF deleted successfully."
      );
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.response?.data?.title ||
        "Unable to delete this PDF. Please try again."
      );
    } finally {
      setDeletingDocumentId(null);
    }
  }

  // Validate and store the selected PDF.
  function handleFileSelection(event) {
    const file = event.target.files?.[0];

    setDocumentError("");
    setDocumentSuccess("");
    setSelectedFile(null);

    if (!file) return;

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setDocumentError("Please select a valid PDF file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setDocumentError("The PDF file must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  // Upload the selected PDF.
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

      await uploadChatbotDocument(
        selectedChatbotId,
        selectedFile
      );

      setSelectedFile(null);

      const fileInput = document.getElementById("pdfUpload");
      if (fileInput) fileInput.value = "";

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

  // Copy the installation code for a chatbot to the customer's clipboard.
  async function handleCopyEmbedCode(chatbot) {
    if (!chatbot.publicId) {
      setChatbotError("The chatbot Public ID is missing. Refresh the chatbot list and try again.");
      return;
    }

    try {
      await navigator.clipboard.writeText(buildEmbedCode(chatbot.publicId));
      setCopiedChatbotId(chatbot.chatbotId);
      setChatbotError("");
    } catch (err) {
      console.error("Unable to copy embed code:", err);
      setChatbotError(
        "Unable to copy the embed code. Please copy it manually from the code box."
      );
    }
  }

  // Open the chat page for a chatbot.
  function handleOpenChat(chatbot) {
    if (!chatbot.isActive || !chatbot.publicId) {
      return;
    }

    navigate(`/chat/${chatbot.publicId}`);
  }

  // Log out the user.
  function handleLogout() {
    logoutUser();
    navigate("/");
  }

  const navigationItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "My Chatbots", icon: Bot },
    { name: "Documents", icon: FileText },
    { name: "Usage", icon: BarChart3 },
    { name: "Settings", icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading your dashboard...</p>
      </div>
    );
  }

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
                    disabled={chatbotsLoading || creatingChatbot || deletingChatbotId !== null}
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
                    disabled={creatingChatbot || deletingChatbotId !== null}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    <Plus size={17} />
                    Create Chatbot
                  </button>
                </div>
              </div>

              {createChatbotSuccess && (
                <div className="mb-5 bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-700">
                    {createChatbotSuccess}
                  </p>
                </div>
              )}

              {showCreateForm && (
                <div className="mb-6 bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-5">
                    Create a New Chatbot
                  </h3>

                  <form onSubmit={handleCreateChatbot} className="space-y-5">

                    {/* Chatbot name */}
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

                    {/* Website domain */}
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                        <Globe size={16} />
                        Website Domain *
                      </label>

                      <input
                        type="text"
                        value={newWebsiteDomain}
                        onChange={(e) => setNewWebsiteDomain(e.target.value)}
                        placeholder="example.com"
                        required
                        maxLength={253}
                        disabled={creatingChatbot}
                        autoComplete="url"
                        className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                      />

                      <p className="text-xs text-slate-500 mt-2">
                        Enter the website where you want to embed this chatbot.
                        Example: example.com or www.example.com.
                      </p>
                    </div>

                    {/* Welcome message */}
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

                    {/* System prompt */}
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
                        disabled={
                          creatingChatbot ||
                          !newChatbotName.trim() ||
                          !newWebsiteDomain.trim()
                        }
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

              {chatbotsLoading && (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-slate-500">
                    Loading your chatbots...
                  </p>
                </div>
              )}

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

                        {/* Installation code customers add to their website. */}
                        <div className="mt-5">
                          <p className="text-sm font-semibold text-slate-800 mb-2">
                            Website Embed Code
                          </p>

                          <p className="text-xs text-slate-500 mb-2">
                            Copy this code and add it to your website before the closing body tag.
                          </p>

                          <pre className="whitespace-pre-wrap break-all rounded-lg bg-slate-900 text-green-300 p-3 text-xs overflow-x-auto">
                            {buildEmbedCode(chatbot.publicId)}
                          </pre>

                          <button
                            type="button"
                            onClick={() => handleCopyEmbedCode(chatbot)}
                            disabled={!chatbot.publicId || deletingChatbotId !== null}
                            className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                          >
                            <Copy size={16} />
                            {copiedChatbotId === chatbot.chatbotId
                              ? "Copied!"
                              : "Copy Embed Code"}
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            setSelectedChatbotId(chatbot.chatbotId);
                            setActivePage("Documents");
                            setDocumentError("");
                            setDocumentSuccess("");
                          }}
                          disabled={deletingChatbotId !== null}
                          className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                        >
                          <FileText size={17} />
                          Manage Documents
                        </button>

                        <button
                          onClick={() => handleOpenChat(chatbot)}
                          disabled={
                            !chatbot.isActive ||
                            !chatbot.publicId ||
                            deletingChatbotId !== null
                          }
                          className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <MessageCircle size={17} />
                          Chat with Bot
                        </button>

                        {/* Permanently delete this chatbot. */}
                        <button
                          onClick={() => handleDeleteChatbot(chatbot)}
                          disabled={deletingChatbotId !== null}
                          className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deletingChatbotId === chatbot.chatbotId ? (
                            <>
                              <RefreshCw
                                size={16}
                                className="animate-spin"
                              />
                              Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 size={17} />
                              Delete Chatbot
                            </>
                          )}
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

                  {documentError && (
                    <div className="mb-5 bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-sm text-red-700">
                        {documentError}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">
                      Uploaded Documents
                    </h3>

                    <button
                      onClick={handleRefreshDocuments}
                      disabled={documentsLoading || deletingDocumentId !== null}
                      className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <RefreshCw
                        size={15}
                        className={documentsLoading ? "animate-spin" : ""}
                      />
                      Refresh
                    </button>
                  </div>

                  {documentsLoading && (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-sm text-slate-500">
                        Loading documents...
                      </p>
                    </div>
                  )}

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

                        const isProcessing =
                          status === "Processing" ||
                          processingDocumentId === documentId;

                        const isDeleting =
                          deletingDocumentId === documentId;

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

                              <div className="flex flex-col sm:flex-row gap-2">
                                <button
                                  onClick={() =>
                                    handleProcessDocument(document)
                                  }
                                  disabled={
                                    !documentId ||
                                    isProcessing ||
                                    isDeleting
                                  }
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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

                                <button
                                  onClick={() =>
                                    handleDeleteDocument(document)
                                  }
                                  disabled={
                                    !documentId ||
                                    isProcessing ||
                                    deletingDocumentId !== null
                                  }
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isDeleting ? (
                                    <>
                                      <RefreshCw
                                        size={15}
                                        className="animate-spin"
                                      />
                                      Deleting...
                                    </>
                                  ) : (
                                    <>
                                      <Trash2 size={15} />
                                      Delete
                                    </>
                                  )}
                                </button>
                              </div>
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

          {activePage === "Usage" && (
            <PlaceholderSection
              title="Usage"
              description="Chatbot usage statistics will be connected in a later step."
            />
          )}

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

// Builds the script customers use to install their chatbot.
function buildEmbedCode(publicId) {
  // Use the current SaaS website's origin so local and production
  // deployments automatically generate the correct widget URL.
  const scriptUrl = `${window.location.origin}/chatbot.js`;

  return `<script src="${scriptUrl}" data-chatbot-id="${publicId}" async></script>`;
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