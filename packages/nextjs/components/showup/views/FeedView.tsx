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
}

export const FeedView: React.FC<FeedViewProps> = ({ username, posts, userPost, onToggleView, onViewProfile }) => {
  const [expandedPost, setExpandedPost] = useState<string | null>(null);

  return (
    <div className="min-h-screen animate-fade-in">
      {/* Header */}
      <header
        className="bg-white/80 backdrop-blur-sm border-b py-4 px-6 sticky top-0 z-10"
        style={{ borderColor: "hsl(var(--border))" }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="w-8"></div>
          <ShowUpTitle view="up" onToggle={onToggleView} interactive={true} size="medium" />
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
      </header>

      {/* Main content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* User's own post */}
        {userPost && (
          <div className="mb-8">
            <div
              className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg border-2"
              style={{ borderColor: "hsl(var(--primary))" }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  <span className="text-white font-bold">{username[0].toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-bold">{username}.showup.eth</p>
                  <p className="text-sm opacity-60">{userPost.timestamp}</p>
                </div>
              </div>
              <div className="w-full aspect-square bg-gray-200 rounded-2xl mb-3">
                {userPost.imageUrl ? (
                  <img src={userPost.imageUrl} alt="Your post" className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-6xl">📸</div>
                )}
              </div>
              <p className="text-sm font-semibold" style={{ color: "hsl(var(--primary))" }}>
                Posted on time! ✓
              </p>
            </div>
          </div>
        )}

        {/* Friends' posts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {posts.map(post => (
            <div
              key={post.id}
              className="bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-lg cursor-pointer hover:scale-105 transition-all"
              onClick={() => setExpandedPost(expandedPost === post.id ? null : post.id)}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: "hsl(var(--primary))" }}
                >
                  <span className="text-white font-bold text-sm">{post.username[0].toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-bold text-sm">{post.username}.showup.eth</p>
                  <p className="text-xs opacity-60">{post.timestamp}</p>
                </div>
              </div>
              <div className="w-full aspect-square bg-gray-200 rounded-2xl mb-3">
                {post.imageUrl ? (
                  <img src={post.imageUrl} alt="Post" className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">📸</div>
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
