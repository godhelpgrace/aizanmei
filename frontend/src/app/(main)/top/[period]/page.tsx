import { redirect } from "next/navigation";

export default function RankingsPeriodPage({ params }: { params: { period: string } }) {
  redirect(`/top?period=${encodeURIComponent(params.period || "today")}`);
}
