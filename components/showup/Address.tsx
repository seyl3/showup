"use client";

interface AddressProps {
  address?: `0x${string}`;
  format?: "short" | "long";
}

export const Address = ({ address, format = "short" }: AddressProps) => {
  if (!address) return <span style={{ color: '#6b7280' }}>No address</span>;

  const displayAddress = format === "short"
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : address;

  return (
    <span style={{
      fontFamily: 'monospace',
      backgroundColor: '#f3f4f6',
      padding: '4px 8px',
      borderRadius: '4px',
      fontSize: '0.875rem',
      wordBreak: 'break-all'
    }}>
      {displayAddress}
    </span>
  );
};
