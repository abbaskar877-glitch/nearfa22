import { UserRound } from "lucide-react";
import { cn } from "../lib/utils";

interface UserAvatarProps {
  src?: string;
  name?: string;
  className?: string;
}

export function UserAvatar({ src, name, className }: UserAvatarProps) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-muted-foreground",
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt={name ? `صورة ${name}` : "الصورة الشخصية"}
          className="size-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <UserRound className="size-1/2" />
      )}
    </span>
  );
}
