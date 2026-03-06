export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      <h1 className="text-3xl font-bold">隐私声明</h1>
      <p className="text-[var(--muted)] leading-8">
        我们仅在提供服务所必要范围内收集你的账号信息、操作记录与资源偏好，用于登录鉴权、内容推荐与服务质量改进。
      </p>
      <p className="text-[var(--muted)] leading-8">
        平台不会在未经许可的情况下向第三方出售个人信息。你可以通过账号设置修改基础信息，或联系平台申请账号数据处理。
      </p>
    </div>
  );
}
