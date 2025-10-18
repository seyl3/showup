import { useState } from "react";
import { Abi, ExtractAbiFunctionNames } from "abitype";
import { createWalletClient, http, parseEther } from "viem";
import { foundry } from "viem/chains";
import { useHardcodedAccount } from "~~/contexts/HardcodedAccountContext";
import { useDeployedContractInfo } from "~~/hooks/scaffold-eth";
import { AllowedChainIds, notification } from "~~/utils/scaffold-eth";
import {
  ContractAbi,
  ContractName,
  ScaffoldWriteContractOptions,
  ScaffoldWriteContractVariables,
  UseScaffoldWriteConfig,
} from "~~/utils/scaffold-eth/contract";
import { usePublicClient } from "wagmi";

type HardcodedWriteContractReturnType<TContractName extends ContractName> = {
  isMining: boolean;
  writeContractAsync: <
    TFunctionName extends ExtractAbiFunctionNames<ContractAbi<TContractName>, "nonpayable" | "payable">,
  >(
    variables: ScaffoldWriteContractVariables<TContractName, TFunctionName>,
    options?: ScaffoldWriteContractOptions,
  ) => Promise<`0x${string}` | undefined>;
};

/**
 * Hook that writes to contracts using hardcoded accounts instead of wagmi
 * Perfect for hackathon demos where you want to quickly switch between test accounts
 */
export function useHardcodedWriteContract<TContractName extends ContractName>(
  config: UseScaffoldWriteConfig<TContractName>,
): HardcodedWriteContractReturnType<TContractName> {
  const { contractName, chainId } = config;
  const { currentAccount } = useHardcodedAccount();
  const [isMining, setIsMining] = useState(false);
  const publicClient = usePublicClient();

  const { data: deployedContractData } = useDeployedContractInfo({
    contractName,
    chainId: (chainId ?? foundry.id) as AllowedChainIds,
  });

  const writeContractAsync = async <
    TFunctionName extends ExtractAbiFunctionNames<ContractAbi<TContractName>, "nonpayable" | "payable">,
  >(
    variables: ScaffoldWriteContractVariables<TContractName, TFunctionName>,
    options?: ScaffoldWriteContractOptions,
  ) => {
    if (!deployedContractData) {
      notification.error("Target Contract is not deployed, did you forget to run `yarn deploy`?");
      return;
    }

    try {
      setIsMining(true);

      // Create wallet client with hardcoded account
      const walletClient = createWalletClient({
        account: currentAccount,
        chain: foundry,
        transport: http("http://127.0.0.1:8545"),
      });

      console.log(`Writing to contract as ${currentAccount.address}`);
      console.log(`Function: ${variables.functionName as string}`, variables.args);

      // Write the contract using viem directly
      const hash = await walletClient.writeContract({
        address: deployedContractData.address as `0x${string}`,
        abi: deployedContractData.abi as Abi,
        functionName: variables.functionName as string,
        args: variables.args as readonly unknown[],
        value: variables.value as bigint | undefined,
      });

      console.log(`Transaction submitted: ${hash}`);

      // Wait for transaction receipt
      if (publicClient) {
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        console.log(`Transaction confirmed in block ${receipt.blockNumber}`);
        notification.success(`Transaction confirmed!`);
      }

      return hash;
    } catch (e: any) {
      console.error("Transaction failed:", e);
      notification.error(e.message || "Transaction failed");
      throw e;
    } finally {
      setIsMining(false);
    }
  };

  return {
    isMining,
    writeContractAsync,
  };
}
