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
  PostCommentView,
  SplashScreen,
  UserProfile,
  ValuePropLogin,
  WelcomeSetup,
} from "~~/components/showup/views";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useAutoDetectShowUpENS } from "~~/hooks/useAutoDetectShowUpENS";

type View =
  | "splash"
  | "login"
  | "welcome"
  | "main"
  | "profile"
  | "feed"
  | "group"
  | "groupFriends"
  | "createGroup"
  | "postComment";

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { ownsShowUpDomain, isLoading: ensLoading, fullDomain } = useAutoDetectShowUpENS();

  // View state management
  const [currentView, setCurrentView] = useState<View>("splash");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedPostUsername, setSelectedPostUsername] = useState<string | null>(null);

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

  // Get specific group info when a group is selected (skip contract calls for demo groups)
  const isDemoGroup =
    selectedGroupId === "demo" ||
    selectedGroupId === "demo2" ||
    selectedGroupId === "demo3" ||
    selectedGroupId === "demo4";

  const { data: selectedGroupInfo } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroup",
    args: selectedGroupId && !isDemoGroup ? [BigInt(selectedGroupId)] : undefined,
  });

  const { data: selectedGroupMembers } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupMembers",
    args: selectedGroupId && !isDemoGroup ? [BigInt(selectedGroupId)] : undefined,
  });

  const { data: userGroupStake } = useScaffoldReadContract({
    contractName: "ShowUpStaking",
    functionName: "getGroupStake",
    args: selectedGroupId && !isDemoGroup && connectedAddress ? [BigInt(selectedGroupId), connectedAddress] : undefined,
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
    // Demo group: just show a mock success message
    if (selectedGroupId === "demo") {
      console.log("Demo post submitted!");
      return;
    }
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
    // Demo group: just return to main view
    if (selectedGroupId === "demo") {
      setCurrentView("main");
      setSelectedGroupId(null);
      return;
    }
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
  const mockGroups =
    userGroups && userGroups.length > 0
      ? userGroups.map(id => ({
          id: id.toString(),
          name: `Group ${id}`,
          profilePicture: undefined,
        }))
      : [
          // Default fake groups to show content
          {
            id: "demo",
            name: "Demo Friends",
            profilePicture: undefined,
          },
          {
            id: "demo2",
            name: "Family",
            profilePicture: undefined,
          },
          {
            id: "demo3",
            name: "Work Squad",
            profilePicture: undefined,
          },
          {
            id: "demo4",
            name: "Travel Buddies",
            profilePicture: undefined,
          },
        ];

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

  // Mock data for demo group
  const demoMembers = [
    { username: "alice", hasPosted: true },
    { username: "bob", hasPosted: true },
    { username: "charlie", hasPosted: true },
    { username: "diana", hasPosted: true },
    { username: "eve", hasPosted: false },
  ];

  const demoFriends = [
    { name: "Alice", username: "alice.showup.eth" },
    { name: "Bob", username: "bob.showup.eth" },
    { name: "Charlie", username: "charlie.showup.eth" },
  ];

  const mockMembers = isDemoGroup
    ? demoMembers
    : selectedGroupMembers
      ? selectedGroupMembers.map((addr, idx) => ({
          username: `user${idx}`,
          hasPosted: idx % 2 === 0,
        }))
      : [];

  const mockFriends = isDemoGroup
    ? demoFriends
    : selectedGroupMembers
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
          className="bg-white/90 backdrop-blur-sm border-2 rounded-2xl p-6 max-w-sm text-center shadow-lg"
          style={{ borderColor: "hsl(var(--primary))" }}
        >
          <h1 className="text-3xl font-handwritten mb-4" style={{ color: "hsl(var(--foreground))" }}>
            <span style={{ color: "hsl(var(--primary-bright))" }}>$</span>
            <span>howUp</span>
          </h1>
          <p className="text-base mb-4" style={{ color: "hsl(var(--foreground))" }}>
            Please connect your wallet to continue
          </p>
          <p className="text-xs opacity-60">Use the Connect Wallet button in the header</p>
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
          onViewPost={postUsername => {
            setSelectedPostUsername(postUsername);
            setCurrentView("postComment");
          }}
        />
      );

    case "group":
      if (!selectedGroupId) {
        setCurrentView("main");
        return null;
      }
      // For demo group, use mock data; for real groups, need contract data
      if (!isDemoGroup && !selectedGroupInfo) {
        setCurrentView("main");
        return null;
      }
      return (
        <GroupPage
          groupId={selectedGroupId}
          groupName={
            selectedGroupId === "demo"
              ? "Demo Friends"
              : selectedGroupId === "demo2"
                ? "Family"
                : selectedGroupId === "demo3"
                  ? "Work Squad"
                  : selectedGroupId === "demo4"
                    ? "Travel Buddies"
                    : selectedGroupInfo?.[1] || "Group"
          }
          stakeAmount={isDemoGroup ? 0.01 : userGroupStake ? Number(userGroupStake[0]) / 1e18 : 0}
          requiredStake={requiredStakeAmount ? Number(requiredStakeAmount) / 1e18 : 0.01}
          onBack={() => {
            setCurrentView("main");
            setSelectedGroupId(null);
          }}
          onQuit={handleQuitGroup}
          onManageFriends={() => setCurrentView("groupFriends")}
          onSubmitPost={handleSubmitPost}
          onViewPost={postUsername => {
            setSelectedPostUsername(postUsername);
            setCurrentView("postComment");
          }}
          members={mockMembers}
        />
      );

    case "groupFriends":
      if (!selectedGroupId) {
        setCurrentView("main");
        return null;
      }
      // For demo group, use mock data; for real groups, need contract data
      if (!isDemoGroup && !selectedGroupInfo) {
        setCurrentView("main");
        return null;
      }
      return (
        <GroupFriends
          groupName={
            selectedGroupId === "demo"
              ? "Demo Friends"
              : selectedGroupId === "demo2"
                ? "Family"
                : selectedGroupId === "demo3"
                  ? "Work Squad"
                  : selectedGroupId === "demo4"
                    ? "Travel Buddies"
                    : selectedGroupInfo?.[1] || "Group"
          }
          members={mockFriends}
          onBack={() => setCurrentView("group")}
          onAddFriend={username => {
            console.log("Add friend:", username);
          }}
        />
      );

    case "createGroup":
      return <CreateGroup onBack={() => setCurrentView("main")} onCreate={name => handleCreateGroup(name)} />;

    case "postComment":
      if (!selectedPostUsername) {
        setCurrentView("main");
        return null;
      }
      return (
        <PostCommentView
          username={selectedPostUsername}
          timestamp="2 minutes ago"
          existingComments={[{ username: "charlie", text: "Amazing!", timestamp: "1 min ago" }]}
          onBack={() => {
            setCurrentView(selectedGroupId ? "group" : "feed");
            setSelectedPostUsername(null);
          }}
          onAddComment={text => {
            console.log("New comment:", text);
          }}
        />
      );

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
