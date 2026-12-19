/* Admin Dashboard Page: Bella - assistant */
import DashTabs from "@/AdminDashboard/components/DashTabs";
import { useTabParam } from "@/AdminDashboard/lib/useTabParam";
import BellaQuestions from "./sections/BellaQuestions";
import BellaSettings from "./sections/BellaSettings";

const TABS = [
  { value: "settings", label: "Settings" },
  { value: "questions", label: "Questions" },
];

/** Bella's own page: how she greets shoppers, and what they asked her. */
export default function DashAssistant() {
  const [tab, setTab] = useTabParam(TABS.map((t) => t.value));

  return (
    <div className="space-y-6">
      <DashTabs options={TABS} value={tab} onChange={setTab} ariaLabel="Bella" />
      <div role="tabpanel" aria-label={TABS.find((t) => t.value === tab).label} className="max-w-[76rem] pb-10">
        {tab === "settings" ? <BellaSettings /> : <BellaQuestions />}
      </div>
    </div>
  );
}
