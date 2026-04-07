import Image from "next/image";

export const Logo = () => {
  return (
    <div className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center">
      <Image
        src="/apple-touch-icon.png"
        alt="EmailBuilder Studio logo"
        width={28}
        height={28}
        className="object-cover"
        priority
      />
    </div>
  );
};

export const LogoSmall = () => {
  return (
    <div className="w-4 h-4 rounded overflow-hidden flex items-center justify-center">
      <Image
        src="/apple-touch-icon.png"
        alt="EmailBuilder Studio logo"
        width={16}
        height={16}
        className="object-cover"
        priority
      />
    </div>
  );
};
