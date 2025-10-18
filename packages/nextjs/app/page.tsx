"use client";

import { useEffect, useState } from "react";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import {
  CreateGroup,
  FeedView,
  GroupFriends,
  GroupPage,
  MainAppNoGroups,
  MainAppWithGroups,
  SplashScreen,
  UserProfile,
  ValuePropLogin,
  WelcomeSetup,
} from "~~/components/showup/views";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useAutoDetectShowUpENS } from "~~/hooks/useAutoDetectShowUpENS";

type View = "splash" | "login" | "welcome" | "main" | "profile" | "feed" | "group" | "groupFriends" | "createGroup";

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { ownsShowUpDomain, isLoading: ensLoading, fullDomain } = useAutoDetectShowUpENS();

  // View state management
  const [currentView, setCurrentView] = useState<View>("splash");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  // Read user groups from contract
  const { data: userGroups } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getUserGroups",
    args: [connectedAddress],
  });

  const { data: requiredStakeAmount } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "stakeAmount",
  });

  // Get specific group info when a group is selected
  const { data: selectedGroupInfo } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroup",
    args: selectedGroupId ? [BigInt(selectedGroupId)] : [BigInt(0)],
  });

  const { data: selectedGroupMembers } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupMembers",
    args: selectedGroupId ? [BigInt(selectedGroupId)] : [BigInt(0)],
  });

  const { data: userGroupStake } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupStake",
    args:
      selectedGroupId && connectedAddress
        ? [BigInt(selectedGroupId), connectedAddress]
        : [BigInt(0), "0x0000000000000000000000000000000000000000" as `0x${string}`],
  });

  // Write functions
  const { writeContractAsync: createGroup } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: submitPost } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });
  const { writeContractAsync: leaveGroup } = useScaffoldWriteContract({ contractName: "ShowUpStaking" });

  // Check if splash screen was already seen (persisted in localStorage)
  useEffect(() => {
    const splashSeen = localStorage.getItem("showup_splash_seen");
    if (splashSeen === "true") {
      setCurrentView("login");
    }
  }, []);

  // Navigation handlers
  const handleSplashComplete = () => {
    localStorage.setItem("showup_splash_seen", "true");
    setCurrentView("login");
  };

  const handleLogin = () => {
    // In production, this would trigger wallet connection
    // For now, we just check if wallet is connected
    if (connectedAddress) {
      setCurrentView("welcome");
    }
  };

  const handleWelcomeComplete = () => {
    // After username is created, go to main app
    setCurrentView("main");
  };

  const handleCreateGroup = async (name: string) => {
    try {
      await createGroup({
        functionName: "createGroup",
        args: [name],
      });
      setCurrentView("main");
    } catch (e) {
      console.error("Error creating group:", e);
    }
  };

  const handleSubmitPost = async () => {
    if (!selectedGroupId) return;
    try {
      const contentHash = `0x${"post".padEnd(64, "0")}` as `0x${string}`;
      await submitPost({
        functionName: "submitPost",
        args: [BigInt(selectedGroupId), contentHash],
      });
    } catch (e) {
      console.error("Error submitting post:", e);
    }
  };

  const handleQuitGroup = async () => {
    if (!selectedGroupId) return;
    try {
      await leaveGroup({
        functionName: "leaveGroup",
        args: [BigInt(selectedGroupId)],
      });
      setCurrentView("main");
      setSelectedGroupId(null);
    } catch (e) {
      console.error("Error leaving group:", e);
    }
  };

  // Extract username from ENS domain (e.g., "alice.showup.eth" -> "alice")
  const username = fullDomain ? fullDomain.replace(".showup.eth", "") : "user";

  // Mock data for demonstration (replace with real data from contracts/XMTP)
  const mockGroups = userGroups
    ? userGroups.map(id => ({
        id: id.toString(),
        name: `Group ${id}`,
        profilePicture: undefined,
      }))
    : [];

  const mockPosts = [
    {
      id: "1",
      username: "alice",
      timestamp: "2 minutes ago",
      comments: [{ username: "bob", text: "Nice!" }],
    },
    {
      id: "2",
      username: "bob",
      timestamp: "5 minutes ago",
    },
  ];

  const mockMembers = selectedGroupMembers
    ? selectedGroupMembers.map((addr, idx) => ({
        username: `user${idx}`,
        hasPosted: idx % 2 === 0,
      }))
    : [];

  const mockFriends = selectedGroupMembers
    ? selectedGroupMembers.slice(0, 3).map((addr, idx) => ({
        name: `Friend${idx}`,
        username: `friend${idx}.showup.eth`,
      }))
    : [];

  // If still loading ENS, show loading state
  if (ensLoading && connectedAddress) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 animate-fade-in">
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 max-w-md text-center shadow-lg">
          <h1 className="text-3xl font-handwritten mb-4">Checking Username...</h1>
          <p className="text-sm opacity-70">Verifying your .showup.eth ownership</p>
          <div className="text-4xl animate-float mt-6">🔍</div>
        </div>
      </div>
    );
  }

  // If no wallet connected, show connect prompt
  if (!connectedAddress && currentView !== "splash" && currentView !== "login") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 animate-fade-in">
        <div
          className="bg-white/90 backdrop-blur-sm border-2 rounded-3xl p-12 max-w-md text-center shadow-lg"
          style={{ borderColor: "hsl(var(--primary))" }}
        >
          <h1 className="text-5xl font-handwritten mb-6" style={{ color: "hsl(var(--foreground))" }}>
            <span style={{ color: "hsl(var(--primary-bright))" }}>$</span>
            <span>howUp</span>
          </h1>
          <p className="text-lg mb-6" style={{ color: "hsl(var(--foreground))" }}>
            Please connect your wallet to continue
          </p>
          <p className="text-sm opacity-60">Use the Connect Wallet button in the header</p>
        </div>
      </div>
    );
  }

  // If no ENS and wallet is connected, show welcome/username creation
  if (connectedAddress && !ownsShowUpDomain && currentView !== "splash" && currentView !== "login") {
    return <WelcomeSetup connectedAddress={connectedAddress} onComplete={handleWelcomeComplete} />;
  }

  // Render based on current view
  switch (currentView) {
    case "splash":
      return <SplashScreen onComplete={handleSplashComplete} />;

    case "login":
      return <ValuePropLogin onLogin={handleLogin} />;

    case "welcome":
      if (!connectedAddress) return null;
      return <WelcomeSetup connectedAddress={connectedAddress} onComplete={handleWelcomeComplete} />;

    case "profile":
      return (
        <UserProfile
          username={username}
          streak={3}
          staked={0.05}
          onBack={() => setCurrentView("main")}
          onResign={() => {
            // Handle resignation
            setCurrentView("login");
          }}
        />
      );

    case "feed":
      return (
        <FeedView
          username={username}
          posts={mockPosts}
          userPost={{ id: "user", username, timestamp: "Just now" }}
          onToggleView={view => setCurrentView(view === "all" ? "main" : "feed")}
          onViewProfile={() => setCurrentView("profile")}
        />
      );

    case "group":
      if (!selectedGroupId || !selectedGroupInfo) {
        setCurrentView("main");
        return null;
      }
      return (
        <GroupPage
          groupId={selectedGroupId}
          groupName={selectedGroupInfo[1] || "Group"}
          stakeAmount={userGroupStake ? Number(userGroupStake[0]) / 1e18 : 0}
          requiredStake={requiredStakeAmount ? Number(requiredStakeAmount) / 1e18 : 0.01}
          onBack={() => {
            setCurrentView("main");
            setSelectedGroupId(null);
          }}
          onQuit={handleQuitGroup}
          onManageFriends={() => setCurrentView("groupFriends")}
          onSubmitPost={handleSubmitPost}
          members={mockMembers}
        />
      );

    case "groupFriends":
      if (!selectedGroupId || !selectedGroupInfo) {
        setCurrentView("main");
        return null;
      }
      return (
        <GroupFriends
          groupName={selectedGroupInfo[1] || "Group"}
          members={mockFriends}
          onBack={() => setCurrentView("group")}
          onAddFriend={username => {
            console.log("Add friend:", username);
          }}
        />
      );

    case "createGroup":
      return <CreateGroup onBack={() => setCurrentView("main")} onCreate={name => handleCreateGroup(name)} />;

    case "main":
    default:
      if (mockGroups.length === 0) {
        return (
          <MainAppNoGroups
            username={username}
            onCreateGroup={() => setCurrentView("createGroup")}
            onViewProfile={() => setCurrentView("profile")}
            onToggleView={view => setCurrentView(view === "up" ? "feed" : "main")}
          />
        );
      } else {
        return (
          <MainAppWithGroups
            username={username}
            groups={mockGroups}
            onCreateGroup={() => setCurrentView("createGroup")}
            onViewProfile={() => setCurrentView("profile")}
            onSelectGroup={groupId => {
              setSelectedGroupId(groupId);
              setCurrentView("group");
            }}
            onToggleView={view => setCurrentView(view === "up" ? "feed" : "main")}
          />
        );
      }
  }
};

export default Home;
