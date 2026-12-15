import Image from 'next/image';

export default function Logo() {
  return <span className="wordmark">
    <Image src="/logo-icon.svg?v=3" alt="" width={39} height={36} unoptimized />
    BuildZn
  </span>;
}
