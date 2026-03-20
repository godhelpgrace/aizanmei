export default function ReleasePage() {
  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      <h1 className="text-3xl font-bold">资源上架说明</h1>
      <p className="text-[var(--muted)] leading-8">
        欢迎上传原创或已授权的歌曲、歌谱、视频资源。请确保标题、作者信息、分类标签完整，便于会众与同工检索。
      </p>
      <p className="text-[var(--muted)] leading-8">
        审核通过后资源将展示在对应频道与搜索结果。若审核未通过，请根据后台提示补充文件质量或版权凭证后再次提交。
      </p>
    </div>
  );
}
