import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import {
  assignChannelSupervisor,
  listChannelSupervisors,
  removeChannelSupervisor,
  type YoutubeChannelSupervisor,
} from "../../lib/youtubeQuizStore";
import type { YoutubeChannelProfile } from "../../data/youtubeCoursesData";

interface ChannelSupervisorsModalProps {
  channel: YoutubeChannelProfile;
  onClose: () => void;
}

const KNOWN_OWNER_SUGGESTION = {
  userId: "tmTZl7HbuqcRh1NjDglYvUQQXOw2",
  displayName: "Miss Fatima Qasim",
};

export function ChannelSupervisorsModal({
  channel,
  onClose,
}: ChannelSupervisorsModalProps) {
  const [supervisors, setSupervisors] = useState<YoutubeChannelSupervisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listChannelSupervisors(channel.id);
      setSupervisors(list);
    } finally {
      setLoading(false);
    }
  }, [channel.id]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim()) {
      toast.error("أدخل معرّف المستخدم (UID) أولاً.");
      return;
    }
    setSaving(true);
    try {
      await assignChannelSupervisor({
        channelId: channel.id,
        userId: userId.trim(),
        displayName: displayName.trim() || "مشرف القناة",
        email: email.trim() || undefined,
      });
      setUserId("");
      setDisplayName("");
      setEmail("");
      toast.success("تم تعيين المشرف بنجاح");
      await loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تعيين المشرف");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (sup: YoutubeChannelSupervisor) => {
    try {
      await removeChannelSupervisor(channel.id, sup.userId);
      setSupervisors((prev) => prev.filter((s) => s.userId !== sup.userId));
      toast.info(`تمت إزالة صلاحية الإشراف عن ${sup.displayName}`);
    } catch {
      toast.error("تعذّرت إزالة المشرف");
    }
  };

  const ownerAlreadyAssigned = supervisors.some(
    (s) => s.userId === KNOWN_OWNER_SUGGESTION.userId,
  );

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[26px] border border-[#E2D4C3] bg-[#FCF8F3] p-5 shadow-2xl dark:border-[#3A2B22] dark:bg-[#1E1611]"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-[#B86A3D]/15 text-[#9E522B] dark:text-[#E5B885]">
              <ShieldCheck className="size-4.5" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold">مشرفو القناة</h3>
              <p className="text-[11px] text-muted-foreground">
                {channel.name} ({channel.handle})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="size-4.5" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[#6E5748] dark:text-[#C8B19B]">
          المشرف يمكنه إضافة وتعديل أسئلة الفيديوهات وإضافة مقاطع جديدة لهذه القناة فقط.
        </p>

        {/* Current Supervisors */}
        <div className="mb-5">
          <p className="mb-2 text-xs font-extrabold">المشرفون الحاليون ({supervisors.length})</p>
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-[#E8DACA] bg-white p-5 dark:border-[#34251C] dark:bg-[#271C16]">
              <LoaderCircle className="size-5 animate-spin text-[#B86A3D]" />
            </div>
          ) : supervisors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-4 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#271C16]">
              لا يوجد مشرف معيّن لهذه القناة بعد.
            </div>
          ) : (
            <div className="space-y-2">
              {supervisors.map((sup) => (
                <div
                  key={sup.userId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#E8DACA] bg-white px-3.5 py-2.5 dark:border-[#34251C] dark:bg-[#271C16]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold">{sup.displayName}</p>
                    <p className="truncate font-mono text-[10px] text-muted-foreground" dir="ltr">
                      {sup.userId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemove(sup)}
                    aria-label="إزالة المشرف"
                    className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assign Form */}
        <form onSubmit={handleAssign} className="space-y-3 border-t border-[#E8DACA] pt-4 dark:border-[#34251C]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold">تعيين مشرف جديد</p>
            {!ownerAlreadyAssigned && (
              <button
                type="button"
                onClick={() => {
                  setUserId(KNOWN_OWNER_SUGGESTION.userId);
                  setDisplayName(KNOWN_OWNER_SUGGESTION.displayName);
                }}
                className="rounded-full bg-[#B86A3D]/12 px-2.5 py-1 text-[10.5px] font-bold text-[#9E522B] hover:bg-[#B86A3D]/20 dark:text-[#E5B885]"
              >
                تعبئة صاحبة القناة
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold">معرّف المستخدم (UID)</label>
            <input
              required
              dir="ltr"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="tmTZl7HbuqcRh1NjDglYvUQQXOw2"
              className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 font-mono text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold">الاسم الظاهر للمشرف</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="مثال: Miss Fatima Qasim"
              className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold">بريد إلكتروني (اختياري للملاحظة)</label>
            <input
              dir="ltr"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-full border border-[#DFCEBA] px-4 text-xs font-bold dark:border-[#3A2B22]"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] disabled:opacity-60 dark:bg-[#B86A3D]"
            >
              {saving ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <UserPlus className="size-3.5" />
              )}
              <span>حفظ المشرف</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
