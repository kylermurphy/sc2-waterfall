// build-advisor/src/pages/BuildJsonTutorial.jsx
// Desktop-friendly tutorial layout with auto-generated sidebar,
// improved typography, and syntax highlighting

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import tutorialMarkdown from "./tutorial.md?raw";


const markdownContent = tutorialMarkdown;

export function BuildJsonTutorial() {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(null);

  // Extract "##" headings for sidebar navigation
  const headings = useMemo(() => {
    return markdownContent
      .split("\n")
      .filter(line => line.startsWith("## "))
      .map(line => {
        const text = line.replace(/^##\s+/, "");
        const id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        return { text, id };
      });
  }, []);

  return (
    <div className="tutorial">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-6">
          <button onClick={() => navigate("/")} className="text-button -ml-2">
            ← Back to builds
          </button>
          <h1>Build file format</h1>
        </header>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <ul className="sticky top-8">
              {headings.map(h => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="block py-2 opacity-80 hover:opacity-100">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          <main className="min-w-0">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h2({ children }) {
                  const text = String(children);
                  const id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                  return <h2 id={id}>{children}</h2>;
                },
                code({ inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const codeString = String(children).replace(/\n$/, "");

                  const handleCopy = async () => {
                    try {
                      await navigator.clipboard.writeText(codeString);
                      setCopied(codeString);
                      setTimeout(() => setCopied(null), 1500);
                    } catch (err) {
                      console.error("Copy failed", err);
                    }
                  };

                  return !inline && match ? (
                    <div className="relative">
                      <button
                        onClick={handleCopy}
                        className="absolute right-2 top-2 z-10 rounded-md bg-neutral-800 px-2 py-1 text-xs opacity-80 hover:opacity-100"
                      >
                        {copied === codeString ? "✓ Copied" : "Copy"}
                      </button>

                      <SyntaxHighlighter
                        style={oneDark}
                        language={match[1]}
                        PreTag="div"
                        className="pt-10"
                        {...props}
                      >
                        {codeString}
                      </SyntaxHighlighter>
                    </div>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {markdownContent}
            </ReactMarkdown>
          </main>
        </div>
      </div>
    </div>
  );
}
