import { useState } from "react";
import { api } from "@/lib/api";
import { Loader2Icon, SaveIcon, XIcon } from "lucide-react";
import { toast } from "react-hot-toast";

interface LyricsEditorProps {
  songId: string;
  initialLyrics: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function LyricsEditor({ songId, initialLyrics, onClose, onSuccess }: LyricsEditorProps) {
  const [text, setText] = useState(initialLyrics || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch(`/songs/${songId}/lyrics`, { lyrics_text: text });
      toast.success("歌词已更新");
      onSuccess();
      onClose();
    } catch (e) {
      console.error(e);
      toast.error("更新失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-white/10 border border-white/20 rounded-xl w-full max-w-2xl flex flex-col shadow-2xl h-[80vh]">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h3 className="text-white font-bold text-lg">编辑歌词</h3>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition"
          >
            <XIcon size={20} />
          </button>
        </div>
        
        <div className="flex-1 p-4 relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-full bg-black/30 text-white p-4 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 font-mono text-sm leading-relaxed"
            placeholder="请输入歌词文本..."
            spellCheck={false}
          />
        </div>

        <div className="p-4 border-t border-white/10 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition text-sm"
          >
            取消
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white shadow-lg transition flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? <Loader2Icon size={16} className="animate-spin" /> : <SaveIcon size={16} />}
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
