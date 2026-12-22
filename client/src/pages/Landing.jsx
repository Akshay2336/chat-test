
import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-900">

      {/* Navigation bar */}
      <nav className="flex items-center justify-between border-b border-slate-100 px-6 py-5 md:px-12">
        <Link to="/" className="text-2xl font-bold tracking-tight text-blue-600">
          PDF AI Assistant
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero section */}
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:px-12 md:py-28">

          <div>
            <span className="inline-flex rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
              AI-powered PDF chatbot platform
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Turn your PDFs into
              <span className="text-blue-600"> intelligent conversations.</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-500">
              Upload your documents, create your own AI chatbot, and let
              your customers get instant answers from your business knowledge.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                Create Your Chatbot
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-slate-200 px-7 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Sign In
              </Link>
            </div>

            <p className="mt-5 text-sm text-slate-400">
              Powered by Azure AI and intelligent document search.
            </p>
          </div>

          {/* Product preview */}
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-2xl shadow-slate-200/60 md:p-8">
            <div className="rounded-2xl bg-white p-5 shadow-sm">

              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl text-white">
                  AI
                </div>

                <div>
                  <h3 className="font-bold">Your AI Assistant</h3>
                  <p className="text-xs text-green-600">Online and ready</p>
                </div>
              </div>

              <div className="space-y-5 py-7">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 p-4 text-sm leading-6 text-slate-700">
                  Hello! How can I help you today?
                </div>

                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 p-4 text-sm leading-6 text-white">
                  Can you answer questions from my PDF documents?
                </div>

                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 p-4 text-sm leading-6 text-slate-700">
                  Absolutely! I can understand your documents and provide
                  relevant answers using AI-powered search.
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                <span className="text-sm text-slate-400">
                  Ask your question...
                </span>
                <span className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">
                  Send
                </span>
              </div>

            </div>
          </div>
        </section>

        {/* Features section */}
        <section className="bg-slate-50 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-7xl">

            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                Everything you need to build an AI chatbot
              </h2>

              <p className="mt-4 text-slate-500">
                Transform your business documents into an intelligent
                assistant with a simple platform.
              </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-3">

              <Feature
                icon="📄"
                title="Document Intelligence"
                description="Store and process PDF documents to build a knowledge base for your chatbot."
              />

              <Feature
                icon="🧠"
                title="AI-Powered Answers"
                description="Use semantic search and AI to generate relevant answers from your documents."
              />

              <Feature
                icon="💬"
                title="Your Own Chatbot"
                description="Create and manage chatbots that can answer your customers' questions."
              />

            </div>
          </div>
        </section>

        {/* Call to action */}
        <section className="px-6 py-20 text-center">
          <h2 className="text-3xl font-bold md:text-4xl">
            Ready to build your AI assistant?
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-slate-500">
            Get started and turn your business documents into useful
            conversations.
          </p>

          <Link
            to="/register"
            className="mt-8 inline-block rounded-xl bg-blue-600 px-8 py-3.5 font-semibold text-white hover:bg-blue-700"
          >
            Get Started
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-100 px-6 py-7 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} PDF AI Assistant. All rights reserved.
      </footer>

    </div>
  );
}

// Reusable feature card component.
function Feature({ icon, title, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg">
      <div className="text-3xl">{icon}</div>

      <h3 className="mt-5 text-xl font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-slate-500">
        {description}
      </p>
    </div>
  );
}
