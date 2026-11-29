import Image from 'next/image';

export default function BrandMark({ size = 30 }) {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Image className="brand-mark-light" src="/icons/dmi-icon-light.svg" alt="" width={size} height={size} unoptimized />
      <Image className="brand-mark-dark" src="/icons/dmi-icon-dark.svg" alt="" width={size} height={size} unoptimized />
    </span>
  );
}
