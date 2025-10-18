"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import scaffoldConfig from "~~/scaffold.config";

// NameWrapper contract address on Sepolia
const NAMEWRAPPER_ADDRESS = "0x0635513f179D50A207757E05759CbD106d7dFcE8";

interface ShowUpENSResult {
  ownsShowUpDomain: boolean;
  username: string | null;
  fullDomain: string | null;
  isLoading: boolean;
}

/**
 * Hook to automatically detect if connected wallet owns any .showup.eth subdomain
 * Uses Alchemy NFT API to query all NFTs and filter for NameWrapper tokens
 */
export function useAutoDetectShowUpENS(): ShowUpENSResult {
  const { address } = useAccount();
  const [result, setResult] = useState<ShowUpENSResult>({
    ownsShowUpDomain: false,
    username: null,
    fullDomain: null,
    isLoading: false,
  });

  useEffect(() => {
    if (!address) {
      setResult({
        ownsShowUpDomain: false,
        username: null,
        fullDomain: null,
        isLoading: false,
      });
      return;
    }

    const checkENSOwnership = async () => {
      setResult(prev => ({ ...prev, isLoading: true }));

      try {
        const alchemyApiKey = scaffoldConfig.alchemyApiKey;
        const alchemyUrl = `https://eth-sepolia.g.alchemy.com/nft/v3/${alchemyApiKey}/getNFTsForOwner`;

        // Fetch ALL NFTs without filtering by contract
        const response = await fetch(`${alchemyUrl}?owner=${address}&withMetadata=true`);

        if (!response.ok) {
          throw new Error("Failed to fetch NFTs");
        }

        const data = await response.json();

        // Filter NameWrapper NFTs
        const nameWrapperNFTs = data.ownedNfts?.filter(
          (nft: any) => nft.contract?.address?.toLowerCase() === NAMEWRAPPER_ADDRESS.toLowerCase(),
        );

        if (nameWrapperNFTs && nameWrapperNFTs.length > 0) {
          // Resolve names for each NameWrapper NFT using ENS Metadata Service
          for (const nft of nameWrapperNFTs) {
            try {
              // Use ENS Metadata Service to resolve tokenId to name
              const metadataUrl = `https://metadata.ens.domains/sepolia/${NAMEWRAPPER_ADDRESS}/${nft.tokenId}`;

              const metadataResponse = await fetch(metadataUrl);
              if (!metadataResponse.ok) {
                continue;
              }

              const metadata = await metadataResponse.json();
              const ensName = metadata.name || "";

              // Check if this is a .showup.eth subdomain
              if (ensName && ensName.endsWith(".showup.eth")) {
                const username = ensName.replace(".showup.eth", "");

                setResult({
                  ownsShowUpDomain: true,
                  username,
                  fullDomain: ensName,
                  isLoading: false,
                });
                return; // Exit early once we find one
              }
            } catch (error) {
              // Silent fail and continue to next NFT
            }
          }
        }

        // If we get here, no .showup.eth subdomain was found
        let showUpNFT = null;

        // Also check if Alchemy provided metadata directly
        if (!showUpNFT) {
          showUpNFT = data.ownedNfts?.find((nft: any) => {
            const name = nft.name || nft.title || "";
            return name.endsWith(".showup.eth");
          });
        }

        if (showUpNFT) {
          const fullDomain = showUpNFT.name || showUpNFT.title || "";
          const username = fullDomain.replace(".showup.eth", "");

          setResult({
            ownsShowUpDomain: true,
            username,
            fullDomain,
            isLoading: false,
          });
        } else {
          setResult({
            ownsShowUpDomain: false,
            username: null,
            fullDomain: null,
            isLoading: false,
          });
        }
      } catch (error) {
        setResult({
          ownsShowUpDomain: false,
          username: null,
          fullDomain: null,
          isLoading: false,
        });
      }
    };

    checkENSOwnership();
  }, [address]);

  return result;
}

