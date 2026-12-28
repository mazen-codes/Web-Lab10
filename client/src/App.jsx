import { useCallback, useEffect, useState } from "react";

const BASE_API = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(
  /\/+$/,
  ""
);

export default function App() {
  const [apiState, setApiState] = useState("pending");
  const [items, setItems] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [errorBanner, setErrorBanner] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [activeEditId, setActiveEditId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const [replyInputs, setReplyInputs] = useState({});

  const pingHealth = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_API}/api/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      setApiState(payload.status === "ok" ? "online" : "offline");
    } catch {
      setApiState("offline");
    }
  }, []);

  const fetchPosts = useCallback(async () => {
    setIsFetching(true);
    setErrorBanner("");
    try {
      const res = await fetch(`${BASE_API}/posts`);
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || `Unable to retrieve posts (${res.status})`);
      }
      setItems(await res.json());
    } catch (err) {
      setErrorBanner(err.message || "Backend service could not be reached.");
    } finally {
      setIsFetching(false);
    }
  }, []);

  useEffect(() => {
    pingHealth();
    fetchPosts();
  }, [pingHealth, fetchPosts]);

  async function onCreateSubmit(event) {
    event.preventDefault();
    const trimmedTitle = newTitle.trim();
    const trimmedBody = newBody.trim();
    if (!trimmedTitle || !trimmedBody) return;

    setIsSaving(true);
    setErrorBanner("");
    try {
      const res = await fetch(`${BASE_API}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmedTitle, content: trimmedBody }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Could not create post.");
      }
      const created = await res.json();
      setItems((current) => [created, ...current]);
      setNewTitle("");
      setNewBody("");
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  function beginEditing(post) {
    setActiveEditId(post.id);
    setDraftTitle(post.title);
    setDraftBody(post.content);
  }

  async function onSaveEdit(postId) {
    setErrorBanner("");
    try {
      const res = await fetch(`${BASE_API}/posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draftTitle.trim(),
          content: draftBody.trim(),
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Could not update post.");
      }
      const updated = await res.json();
      setItems((current) => current.map((entry) => (entry.id === postId ? updated : entry)));
      setActiveEditId(null);
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function onDeletePost(postId) {
    setErrorBanner("");
    try {
      const res = await fetch(`${BASE_API}/posts/${postId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Could not delete post.");
      }
      setItems((current) => current.filter((entry) => entry.id !== postId));
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function onReplySubmit(event, postId) {
    event.preventDefault();
    const draft = replyInputs[postId] || { author: "", text: "" };
    const message = draft.text?.trim();
    if (!message) return;

    setErrorBanner("");
    try {
      const res = await fetch(`${BASE_API}/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: draft.author?.trim() || "Anonymous",
          text: message,
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Could not submit reply.");
      }
      const added = await res.json();
      setItems((current) =>
        current.map((entry) =>
          entry.id === postId
            ? { ...entry, comments: [...(entry.comments || []), added] }
            : entry
        )
      );
      setReplyInputs((current) => ({
        ...current,
        [postId]: { author: "", text: "" },
      }));
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  return (
    <main className="layout">
      <header className="topbar">
        <div>
          <span className="kicker">CSE343 · Lab 10</span>
          <h1>Discussion Feed</h1>
          <p className="lead">
            Containerized Express &amp; MongoDB service wired with GitHub Actions
            verification and Railway hosting.
          </p>
        </div>

        <aside className="health-widget">
          <span className={`indicator indicator-${apiState}`} />
          <div className="health-text">
            <strong>
              {apiState === "online"
                ? "Service Online"
                : apiState === "pending"
                ? "Checking Status..."
                : "Service Offline"}
            </strong>
            <small>{BASE_API}</small>
          </div>
          <button
            type="button"
            className="control control-outline control-compact"
            onClick={() => {
              pingHealth();
              fetchPosts();
            }}
          >
            Sync
          </button>
        </aside>
      </header>

      {errorBanner && <div className="error-box">{errorBanner}</div>}

      <section className="surface compose-box">
        <h2>Create a Post</h2>
        <form onSubmit={onCreateSubmit} className="field-group">
          <input
            type="text"
            placeholder="Headline"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />
          <textarea
            rows={3}
            placeholder="Share an update or note..."
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            required
          />
          <div className="align-end">
            <button
              type="submit"
              className="control control-solid"
              disabled={isSaving}
            >
              {isSaving ? "Posting..." : "Post Entry"}
            </button>
          </div>
        </form>
      </section>

      <section className="feed">
        <div className="feed-header">
          <h2>All Entries ({items.length})</h2>
        </div>

        {isFetching ? (
          <p className="hint">Fetching entries from the server...</p>
        ) : items.length === 0 ? (
          <div className="surface hint">
            Nothing has been posted yet. Start the feed using the form above.
          </div>
        ) : (
          items.map((post) => {
            const replyDraft = replyInputs[post.id] || { author: "", text: "" };
            const editing = activeEditId === post.id;

            return (
              <article key={post.id} className="surface entry-card">
                {editing ? (
                  <div className="field-group">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                    />
                    <textarea
                      rows={3}
                      value={draftBody}
                      onChange={(e) => setDraftBody(e.target.value)}
                    />
                    <div className="button-row">
                      <button
                        type="button"
                        className="control control-solid control-compact"
                        onClick={() => onSaveEdit(post.id)}
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        className="control control-outline control-compact"
                        onClick={() => setActiveEditId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="entry-top">
                      <h3>{post.title}</h3>
                      <div className="button-row">
                        <button
                          type="button"
                          className="control control-outline control-compact"
                          onClick={() => beginEditing(post)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="control control-warn control-compact"
                          onClick={() => onDeletePost(post.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <p className="entry-copy">{post.content}</p>
                  </>
                )}

                <div className="replies">
                  <h4>Replies ({post.comments?.length || 0})</h4>
                  {(post.comments || []).map((reply) => (
                    <div key={reply.id} className="reply-item">
                      <strong>{reply.author}</strong>
                      <span>{reply.text}</span>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => onReplySubmit(e, post.id)}
                    className="reply-form"
                  >
                    <input
                      type="text"
                      placeholder="Name (optional)"
                      value={replyDraft.author}
                      onChange={(e) =>
                        setReplyInputs((current) => ({
                          ...current,
                          [post.id]: { ...replyDraft, author: e.target.value },
                        }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyDraft.text}
                      onChange={(e) =>
                        setReplyInputs((current) => ({
                          ...current,
                          [post.id]: { ...replyDraft, text: e.target.value },
                        }))
                      }
                      required
                    />
                    <button
                      type="submit"
                      className="control control-outline control-compact"
                    >
                      Reply
                    </button>
                  </form>
                </div>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
