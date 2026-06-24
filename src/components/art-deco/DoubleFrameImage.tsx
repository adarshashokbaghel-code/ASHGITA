import { cn } from "@/lib/utils";
import Image from "next/image";

interface DoubleFrameImageProps {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
}

export function DoubleFrameImage({
  src,
  alt,
  className,
  width = 120,
  height = 120,
}: DoubleFrameImageProps) {
  return (
    <div
      className={cn(
        "group relative border border-primary/60 p-2 transition-all duration-500 hover:border-primary gold-glow-hover",
        className
      )}
    >
      <div className="border-2 border-obsidian p-1">
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          className="h-full w-full object-cover grayscale transition-all duration-500 group-hover:grayscale-0"
        />
      </div>
    </div>
  );
}
