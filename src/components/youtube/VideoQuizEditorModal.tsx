import { HelpCircle, X } from "lucide-react";
import type { YoutubeQuizQuestion } from "../../lib/youtubeQuizStore";
import { VideoQuizBuilder } from "./VideoQuizBuilder";

interface VideoQuizEditorModalProps {
  channelId: string;
  videoId: string;
  videoTitle: string;
  initialQuestions: YoutubeQuizQuestion[];
  currentPlayerSecond?: number | null;
  onClose: () => void;
  onSaved?: (questions: YoutubeQuizQuestion[]) => void;
}

export function VideoQuizEditorModal({
  channelId,
  videoId,
  videoTitle,
  initialQuestions,
  currentPlayerSecond,
  onClose,
  onSaved,
}: VideoQuizEditorModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-[26px] border border-[#E2D4C3] bg-[#F6EFE6] p-5 shadow-2xl dark:border-[#3A2B22] dark:bg-[#19120D]"
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 font-display text-base font-extrabold">
              <HelpCircle className="size-4.5 text-[#EE7341]" />
              <span>أسئلة المقطع</span>
            </h3>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {videoTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="size-4.5" />
          </button>
        </div>

        <VideoQuizBuilder
          key={videoId}
          channelId={channelId}
          videoId={videoId}
          initialQuestions={initialQuestions}
          currentPlayerSecond={currentPlayerSecond}
          onSaved={onSaved}
          autoOpenFormWhenEmpty
        />
      </div>
    </div>
  );
}
