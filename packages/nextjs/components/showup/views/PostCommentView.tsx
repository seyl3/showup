"use client";

import React, { useState } from "react";

interface Comment {
  username: string;
  text: string;
  timestamp: string;
}

interface PostCommentViewProps {
  username: string;
  postImageUrl?: string;
  timestamp: string;
  existingComments: Comment[];
  onBack: () => void;
  onAddComment: (text: string) => void;
}

export const PostCommentView: React.FC<PostCommentViewProps> = ({
  username,
  postImageUrl,
  timestamp,
  existingComments,
  onBack,
  onAddComment,
}) => {
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState<Comment[]>(existingComments);

  const handleSubmitComment = () => {
    if (commentText.trim()) {
      const newComment: Comment = {
        username: "you",
        text: commentText.trim(),
        timestamp: "Just now",
      };
      setComments([...comments, newComment]);
      onAddComment(commentText.trim());
      setCommentText("");
    }
  };

  return (
    <div className="min-h-screen animate-fade-in px-6 py-8 pb-32">
      <div className="max-w-2xl mx-auto">
        {/* Back button */}
        <button
          onClick={onBack}
          className="mb-6 px-6 py-3 rounded-2xl font-semibold border-2 transition-all hover:scale-105"
          style={{ borderColor: "white", backgroundColor: "white", color: "hsl(var(--primary))" }}
        >
          ← Back
        </button>

        {/* Post Image */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: "hsl(var(--primary))" }}
            >
              <span className="text-white font-bold text-lg">{username[0].toUpperCase()}</span>
            </div>
            <div>
              <p className="font-bold text-lg">{username}</p>
              <p className="text-sm opacity-60">{timestamp}</p>
            </div>
          </div>

          {/* Image placeholder */}
          <div
            className="w-full aspect-square rounded-2xl flex items-center justify-center mb-4"
            style={{
              background: postImageUrl
                ? `url(${postImageUrl}) center/cover`
                : "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-bright)))",
            }}
          >
            {!postImageUrl && <span className="text-6xl">📸</span>}
          </div>
        </div>

        {/* Comments section */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg mb-6">
          <h3 className="text-xl font-bold mb-4">Comments</h3>

          {/* Comments list */}
          <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
            {comments.length === 0 ? (
              <p className="text-center opacity-60 italic py-4">No comments yet. Be the first!</p>
            ) : (
              comments.map((comment, idx) => (
                <div key={idx} className="flex gap-3 p-3 bg-white/60 rounded-2xl">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: "hsl(var(--primary))" }}
                  >
                    <span className="text-white font-bold text-sm">{comment.username[0].toUpperCase()}</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{comment.username}</p>
                    <p className="text-sm mt-1">{comment.text}</p>
                    <p className="text-xs opacity-50 mt-1">{comment.timestamp}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add comment input */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add a comment..."
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              onKeyPress={e => e.key === "Enter" && handleSubmitComment()}
              className="flex-1 px-4 py-3 border-2 rounded-2xl text-lg bg-white/80"
              style={{ borderColor: "hsl(var(--border))" }}
            />
            <button
              onClick={handleSubmitComment}
              disabled={!commentText.trim()}
              className="px-6 py-3 rounded-2xl font-semibold text-white transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: "hsl(var(--primary))" }}
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
