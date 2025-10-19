"use client";
import { useState, useEffect } from "react";
import { useQuickAuth,useMiniKit } from "@coinbase/onchainkit/minikit";
import { useRouter } from "next/navigation";
import { minikitConfig } from "../minikit.config";
import styles from "./page.module.css";

interface AuthResponse {
  success: boolean;
  user?: {
    fid: number; // FID is the unique identifier for the user
    issuedAt?: number;
    expiresAt?: number;
  };
  message?: string; // Error messages come as 'message' not 'error'
}


export default function Home() {
  const { isFrameReady, setFrameReady, context } = useMiniKit();
  const router = useRouter();

  // Initialize the miniapp
  useEffect(() => {
    if (!isFrameReady) {
      setFrameReady();
    }
  }, [setFrameReady, isFrameReady]);

  const { data: authData, isLoading: isAuthLoading } = useQuickAuth<AuthResponse>(
    "/api/auth",
    { method: "GET" }
  );

  return (
    <div className={styles.container}>
      <button className={styles.closeButton} type="button">
        ✕
      </button>

      <div className={styles.content}>
        <div className={styles.waitlistForm}>
          <h1 className={styles.title}>{minikitConfig.miniapp.name.toUpperCase()}</h1>

          <p className={styles.subtitle}>
             Hey {context?.user?.displayName || "there"}, welcome to ShowUp!<br />
            Post authentically on time with staking incentives.
          </p>

          <div className={styles.form}>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              {isAuthLoading ? "Verifying your identity..." :
               authData?.success ? `Authenticated as FID: ${authData.user?.fid}` :
               "Authenticating..."}
            </p>

            <button
              onClick={() => router.push("/dashboard")}
              className={styles.joinButton}
            >
              🚀 Launch ShowUp App
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
