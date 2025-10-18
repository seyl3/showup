"use client";

// @refresh reset
import { Balance } from "../Balance";
import { AddressInfoDropdown } from "./AddressInfoDropdown";
import { AddressQRCodeModal } from "./AddressQRCodeModal";
import { RevealBurnerPKModal } from "./RevealBurnerPKModal";
import { WrongNetworkDropdown } from "./WrongNetworkDropdown";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Address } from "viem";
import { useNetworkColor } from "~~/hooks/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { getBlockExplorerAddressLink } from "~~/utils/scaffold-eth";
import { useHardcodedAccount } from "~~/contexts/HardcodedAccountContext";

/**
 * Custom Wagmi Connect Button (watch balance + custom design)
 * Modified to use hardcoded accounts for hackathon demo
 */
export const RainbowKitCustomConnectButton = () => {
  const networkColor = useNetworkColor();
  const { targetNetwork } = useTargetNetwork();
  const { currentAccount, accountInfo } = useHardcodedAccount();

  // Always show the hardcoded account as "connected"
  const blockExplorerAddressLink = getBlockExplorerAddressLink(targetNetwork, currentAccount.address);

  return (
    <>
      <div className="flex flex-col items-center mr-1">
        <Balance address={currentAccount.address as Address} className="min-h-0 h-auto" />
        <span className="text-xs" style={{ color: networkColor }}>
          {targetNetwork.name}
        </span>
      </div>
      <AddressInfoDropdown
        address={currentAccount.address as Address}
        displayName={accountInfo.name}
        ensAvatar={undefined}
        blockExplorerAddressLink={blockExplorerAddressLink}
      />
      <AddressQRCodeModal address={currentAccount.address as Address} modalId="qrcode-modal" />
      <RevealBurnerPKModal />
    </>
  );
};
