"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { useMiniKit } from "@coinbase/onchainkit/minikit";
import { useRouter } from "next/navigation";
import { useShowUpUserData, useShowUpRead } from "../../hooks/useShowUpContract";

export default function Dashboard() {
  const { address } = useAccount();
  const { context } = useMiniKit();
  const router = useRouter();
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Get user's groups with polling enabled
  const { userGroups, refetchUserGroups } = useShowUpUserData(address, { watch: true });

  const displayUsername = context?.user?.username
    ? `@${context.user.username}`
    : context?.user?.displayName
    ? context.user.displayName
    : "User";

  if (!address) {
    return (
      <div style={{
        padding: '40px 20px',
        textAlign: 'center',
        maxWidth: '600px',
        margin: '0 auto'
      }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '16px' }}>Welcome to ShowUp</h1>
        <p style={{ color: '#666', marginBottom: '24px' }}>
          Please connect your wallet to continue
        </p>
      </div>
    );
  }

  return (
    <div style={{
      padding: '20px',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{
        marginBottom: '32px',
        paddingBottom: '16px',
        borderBottom: '2px solid #e5e7eb'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          {context?.user?.pfpUrl && (
            <img
              src={context.user.pfpUrl}
              alt="Profile"
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                border: '2px solid #3b82f6'
              }}
            />
          )}
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>
              {displayUsername}
            </h1>
            <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: 0 }}>
              {address.slice(0, 6)}...{address.slice(-4)}
            </p>
          </div>
        </div>
      </div>

      {/* My Groups Section */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0 }}>
            My Groups ({(userGroups as bigint[])?.length || 0})
          </h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => refetchUserGroups()}
              style={{
                backgroundColor: '#e5e7eb',
                color: '#374151',
                padding: '10px 16px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              🔄 Refresh
            </button>
            <button
              onClick={() => router.push('/create-group')}
              style={{
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              + Create New Group
            </button>
          </div>
        </div>

        {/* Groups List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {userGroups && (userGroups as bigint[]).length > 0 ? (
            (userGroups as bigint[]).map((groupId) => (
              <GroupCard key={groupId.toString()} groupId={groupId} address={address} />
            ))
          ) : (
            <div style={{
              backgroundColor: '#f3f4f6',
              border: '2px dashed #d1d5db',
              borderRadius: '12px',
              padding: '40px 20px',
              textAlign: 'center'
            }}>
              <p style={{ color: '#6b7280', marginBottom: '16px' }}>
                You haven&apos;t joined any groups yet
              </p>
              <button
                onClick={() => router.push('/create-group')}
                style={{
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Create Your First Group
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function GroupCard({ groupId, address }: { groupId: bigint; address: `0x${string}` }) {
  const router = useRouter();

  // Get group info
  const { data: groupInfo } = useShowUpRead("getGroup", [groupId]);
  const { data: roundInfo } = useShowUpRead("getGroupRoundInfo", [groupId]);
  const { data: stakingStatus } = useShowUpRead("areAllMembersStaked", [groupId]);
  const { data: userStake } = useShowUpRead("getGroupStake", [groupId, address]);

  if (!groupInfo) return null;

  const group = groupInfo as readonly unknown[];
  const round = roundInfo as readonly unknown[];
  const staking = stakingStatus as readonly unknown[];
  const stake = userStake as readonly unknown[];

  const groupName = group[1] as string;
  const memberCount = Number(group[3]);
  const isActive = round[2] as boolean;
  const allStaked = staking?.[0] as boolean;
  const stakedCount = staking?.[1] ? Number(staking[1]) : 0;
  const hasStaked = stake?.[1] as boolean;

  const getStatus = () => {
    if (isActive) {
      return { text: "Round in progress", color: "#10b981", bg: "#d1fae5" };
    }
    if (allStaked) {
      return { text: "Ready to start!", color: "#3b82f6", bg: "#dbeafe" };
    }
    return { text: "Waiting for stakes", color: "#f59e0b", bg: "#fef3c7" };
  };

  const status = getStatus();

  return (
    <div
      onClick={() => router.push(`/group/${groupId}`)}
      style={{
        backgroundColor: 'white',
        border: '2px solid #e5e7eb',
        borderRadius: '12px',
        padding: '20px',
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = '#3b82f6';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = '#e5e7eb';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', margin: '0 0 8px 0' }}>
            {groupName}
          </h3>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: 0 }}>
            👥 {stakedCount}/{memberCount} staked
          </p>
        </div>
        <span
          style={{
            backgroundColor: status.bg,
            color: status.color,
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '0.75rem',
            fontWeight: '600'
          }}
        >
          {status.text}
        </span>
      </div>

      {!hasStaked && (
        <div style={{
          backgroundColor: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '6px',
          padding: '8px 12px',
          marginTop: '12px'
        }}>
          <span style={{ color: '#92400e', fontSize: '0.875rem', fontWeight: '600' }}>
            ⚠️ You need to stake!
          </span>
        </div>
      )}
    </div>
  );
}
