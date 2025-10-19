"use client";

import React, { useState } from "react";
import { ShowUpTitle } from "../ShowUpTitle";

interface Post {
  id: string;
  username: string;
  timestamp: string;
  imageUrl?: string;
  comments?: Comment[];
}

interface Comment {
  username: string;
  text: string;
}

interface FeedViewProps {
  username: string;
  posts: Post[];
  userPost?: Post;
  onToggleView: (view: "all" | "up") => void;
  onViewProfile: () => void;
  onViewPost?: (username: string) => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  username,
  posts,
  userPost,
  onToggleView,
  onViewProfile,
  onViewPost,
}) => {
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<"all" | "up">("up");

  const handleToggle = (view: "all" | "up") => {
    setCurrentView(view);
    if (view === "all") {
      onToggleView(view);
    }
  };

  return (
    <div className="min-h-screen animate-fade-in" style={{ background: "hsl(var(--background))" }}>
      {/* Header with profile button above */}
      <header className="py-4 px-6 sticky top-0 z-10" style={{ background: "hsl(var(--background))" }}>
        <div className="max-w-6xl mx-auto">
          {/* Profile button on top right */}
          <div className="flex justify-end mb-4">
            <button
              onClick={onViewProfile}
              className="flex items-center gap-2 px-4 py-2 rounded-full hover:bg-white/60 transition-all"
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "hsl(var(--primary))" }}
              >
                <span className="text-white text-sm font-bold">{username[0].toUpperCase()}</span>
              </div>
              <span className="text-sm font-medium opacity-70">{username}.showup.eth</span>
            </button>
          </div>
          {/* Title centered */}
          <div className="flex justify-center">
            <ShowUpTitle view={currentView} onToggle={handleToggle} interactive={true} size="medium" />
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* User's own post - smaller with comments */}
        {userPost && (
          <div className="mb-8">
            <div
              className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg border-2 cursor-pointer hover:scale-105 transition-all"
              style={{ borderColor: "hsl(var(--primary))" }}
              onClick={() => setExpandedPost(expandedPost === userPost.id ? null : userPost.id)}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  <span className="text-white font-bold text-sm">{username[0].toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-bold text-sm">{username}.showup.eth</p>
                  <p className="text-xs opacity-60">{userPost.timestamp}</p>
                </div>
              </div>
              <div className="w-full aspect-square bg-gray-200 rounded-2xl mb-3">
                {userPost.imageUrl ? (
                  <img src={userPost.imageUrl} alt="Your post" className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">📸</div>
                )}
              </div>
              <p className="text-sm font-semibold mb-3" style={{ color: "hsl(var(--primary))" }}>
                Posted on time! ✓
              </p>
              {expandedPost === userPost.id && userPost.comments && (
                <div className="mt-3 space-y-2">
                  {userPost.comments.map((comment, idx) => (
                    <div key={idx} className="text-sm p-2 bg-white/60 rounded-xl">
                      <span className="font-semibold">{comment.username}:</span> {comment.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Friends' posts - bigger */}
        <div className="max-w-2xl mx-auto space-y-6">
          {posts.map(post => (
            <div
              key={post.id}
              className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg cursor-pointer hover:scale-105 transition-all"
              onClick={() => onViewPost && onViewPost(post.username)}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  <span className="text-white font-bold">{post.username[0].toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-bold">{post.username}.showup.eth</p>
                  <p className="text-sm opacity-60">{post.timestamp}</p>
                </div>
              </div>
              <div className="w-full aspect-square bg-gray-200 rounded-2xl mb-3">
                {post.imageUrl ? (
                  <img src={post.imageUrl} alt="Post" className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-6xl">📸</div>
                )}
              </div>
              {expandedPost === post.id && post.comments && (
                <div className="mt-3 space-y-2">
                  {post.comments.map((comment, idx) => (
                    <div key={idx} className="text-sm p-2 bg-white/60 rounded-xl">
                      <span className="font-semibold">{comment.username}:</span> {comment.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
